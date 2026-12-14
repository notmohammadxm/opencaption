import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';
import { isExtensionMessage, type ExtensionMessage } from '../src/domain/messages';
import { transitionSession, type SessionSnapshot } from '../src/domain/session/types';

let currentSession: SessionSnapshot | null = null;
const SESSION_KEY = 'opendub.session.v1';

async function getSession(): Promise<SessionSnapshot | null> {
  if (currentSession) return currentSession;
  const stored = await browser.storage.local.get(SESSION_KEY);
  currentSession = (stored[SESSION_KEY] as SessionSnapshot | undefined) ?? null;
  return currentSession;
}

async function persistSession(session: SessionSnapshot | null): Promise<void> {
  currentSession = session;
  await browser.storage.local.set({ [SESSION_KEY]: session });
  await browser.runtime.sendMessage({ type: 'SESSION_STATE', session }).catch(() => undefined);
}

async function ensureOffscreenDocument(): Promise<void> {
  if (!('offscreen' in chrome) || !chrome.offscreen) throw new Error('Offscreen Documents are unavailable in this browser.');
  if (!(await chrome.offscreen.hasDocument())) {
    await chrome.offscreen.createDocument({
      url: 'offscreen.html',
      reasons: [chrome.offscreen.Reason.USER_MEDIA],
      justification: 'Capture and process tab audio after the user explicitly starts a dubbing session.',
    });
  }
}

async function installCaptionOverlay(tabId: number): Promise<void> {
  await chrome.scripting.executeScript({ target: { tabId }, func: () => {
    const key = '__opendub_caption_host__';
    if (document.getElementById(key)) return;
    const host = document.createElement('div');
    host.id = key;
    host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;';
    const shadow = host.attachShadow({ mode: 'closed' });
    const style = document.createElement('style');
    style.textContent = '.wrap{position:fixed;left:50%;bottom:8%;transform:translateX(-50%);max-width:min(88vw,1100px);padding:10px 18px;border-radius:12px;background:rgba(0,0,0,.78);color:#fff;font:600 20px/1.45 system-ui,sans-serif;text-align:center;white-space:pre-wrap;text-shadow:0 1px 2px #000}.source{opacity:.8;font-size:.78em;margin-bottom:4px}';
    const wrap = document.createElement('div'); wrap.className = 'wrap'; wrap.hidden = true;
    const source = document.createElement('div'); source.className = 'source';
    const translated = document.createElement('div');
    wrap.append(source, translated); shadow.append(style, wrap); document.documentElement.append(host);
    chrome.runtime.onMessage.addListener((message: {type?: string; sourceText?: string; translatedText?: string; mode?: string}) => {
      if (message.type !== 'CAPTION_RENDER') return;
      source.textContent = message.mode === 'translation' ? '' : (message.sourceText ?? '');
      translated.textContent = message.translatedText ?? '';
      source.hidden = message.mode === 'translation';
      wrap.hidden = !translated.textContent;
    });
  }});
}

browser.runtime.onMessage.addListener((raw: unknown) => {
  if (!isExtensionMessage(raw)) return;
  const message = raw as ExtensionMessage;
  if (message.type === 'SESSION_GET') {
    void getSession().then((session) => browser.runtime.sendMessage({ type: 'SESSION_STATE', session }));
    return;
  }
  if (message.type === 'SESSION_START') {
    void (async () => {
      if (!message.streamId) throw new Error('No supported tab-capture stream was supplied.');
      const old = await getSession();
      if (old && !['idle', 'failed'].includes(old.status)) throw new Error('A dubbing session is already active.');
      const next: SessionSnapshot = {
        id: crypto.randomUUID(), tabId: message.tabId, status: 'requesting',
        captureKind: 'chromium-tab', targetLanguage: message.targetLanguage, updatedAt: Date.now(),
      };
      await persistSession(next);
      await installCaptionOverlay(message.tabId).catch(() => undefined);
      await ensureOffscreenDocument();
      await browser.runtime.sendMessage({
        type: 'OFFSCREEN_START', streamId: message.streamId, sessionId: next.id,
        targetLanguage: message.targetLanguage,
      });
    })().catch(async (error: unknown) => {
      const session = await getSession();
      if (session && session.status !== 'failed') {
        await persistSession(transitionSession(session, 'failed', { error: error instanceof Error ? error.message : String(error) }));
      }
    });
    return;
  }
  if (message.type === 'SESSION_STOP') {
    void (async () => {
      const session = await getSession();
      if (session && session.status !== 'stopping') await persistSession(transitionSession(session, 'stopping'));
      await browser.runtime.sendMessage({ type: 'OFFSCREEN_STOP' }).catch(() => undefined);
      await persistSession(null);
    })();
    return;
  }
  if (message.type === 'ENGINE_STATUS' && message.status === 'error') {
    void getSession().then(async (session) => {
      if (session && session.status !== 'failed') await persistSession(transitionSession(session, 'failed', { error: message.message }));
    });
    return;
  }
  if (message.type === 'CAPTION_CUE') {
    void getSession().then((session) => {
      if (session) void browser.tabs.sendMessage(session.tabId, {
        type: 'CAPTION_RENDER', sourceText: message.cue.sourceText,
        translatedText: message.cue.translatedText, mode: 'dual',
      }).catch(() => undefined);
    });
  }
});

export default defineBackground(() => {
  browser.runtime.onInstalled.addListener(() => {
    void browser.storage.local.set({ 'opendub.installedAt': Date.now() });
  });
});
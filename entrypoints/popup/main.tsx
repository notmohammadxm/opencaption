import { browser } from 'wxt/browser';
import React, { useEffect, useState, type ChangeEvent } from 'react';
import { createRoot } from 'react-dom/client';
import { LANGUAGES } from '../../src/domain/languages';
import type { SessionSnapshot } from '../../src/domain/session/types';
import { loadSettings, saveSettings } from '../../src/storage/settings';
import './style.css';

function Popup() {
  const [language, setLanguage] = useState('fa');
  const [session, setSession] = useState<SessionSnapshot | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState('Model files are downloaded only after permission is granted.');
  const captureAvailable = typeof chrome !== 'undefined' && Boolean(chrome.tabCapture?.getMediaStreamId);

  useEffect(() => {
    void loadSettings().then((settings) => setLanguage(settings.targetLanguage));
    const listener = (message: {type?: string; session?: SessionSnapshot | null; message?: string}) => {
      if (message.type === 'SESSION_STATE') setSession(message.session ?? null);
      if (message.type === 'ENGINE_STATUS' && message.message) setNote(message.message);
    };
    browser.runtime.onMessage.addListener(listener);
    void browser.runtime.sendMessage({ type: 'SESSION_GET' });
    return () => browser.runtime.onMessage.removeListener(listener);
  }, []);

  async function start(): Promise<void> {
    setBusy(true);
    try {
      if (!captureAvailable) throw new Error('This browser build does not provide full-tab audio capture.');
      const origins = ['https://huggingface.co/*', 'https://*.hf.co/*'];
      const hasAccess = await browser.permissions.contains({ origins });
      if (!hasAccess) {
        const granted = await browser.permissions.request({ origins });
        if (!granted) throw new Error('Model download permission was not granted. No audio was captured.');
        setNote('Permission granted. Press Start once more to start the session.');
        return;
      }
      const [tab] = await browser.tabs.query({ active: true, currentWindow: true });
      if (!tab?.id) throw new Error('No active tab was found.');
      const streamId = await chrome.tabCapture.getMediaStreamId({ targetTabId: tab.id });
      await saveSettings({ ...(await loadSettings()), targetLanguage: language });
      await browser.runtime.sendMessage({ type: 'SESSION_START', tabId: tab.id, streamId, targetLanguage: language });
      setNote('Starting local models and audio pipeline…');
    } catch (error) { setNote(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }

  async function stop(): Promise<void> {
    setBusy(true);
    try {
      await browser.runtime.sendMessage({ type: 'SESSION_STOP', reason: 'user' });
      setSession(null); setNote('Session stopped.');
    } catch (error) { setNote(error instanceof Error ? error.message : String(error)); }
    finally { setBusy(false); }
  }

  const active = Boolean(session && !['idle', 'failed'].includes(session.status));
  return <main className="shell">
    <header><div className="mark">OD</div><div><h1>OpenDub</h1><p>Local live dubbing</p></div><span className="status">{active ? session?.status : 'READY'}</span></header>
    <section className="field"><label htmlFor="language">Translate into</label>
      <select id="language" value={language} onChange={(event: ChangeEvent<HTMLSelectElement>) => setLanguage(event.target.value)}>
        {LANGUAGES.map((item) => <option value={item.code} key={item.code}>{item.nativeName} — {item.name}</option>)}
      </select>
    </section>
    <section className="notice"><strong>{captureAvailable ? 'Chrome tab capture' : 'Limited capture mode'}</strong>
      <span>{captureAvailable ? 'Captures the active tab after you press Start.' : 'Full-tab audio capture is unavailable in this browser build.'}</span>
    </section>
    {active ? <button className="stop" onClick={() => void stop()} disabled={busy}>Stop session</button>
      : <button className="start" onClick={() => void start()} disabled={busy}>{busy ? 'Starting…' : 'Start live dubbing'}</button>}
    <p className="note" role="status">{note}</p>
    <footer><span>Local inference</span><span>·</span><span>No account</span><span>·</span><span>Open source</span></footer>
  </main>;
}

createRoot(document.getElementById('root')!).render(<Popup />);
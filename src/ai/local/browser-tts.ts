/** Uses browser-reported local voices only. Availability and output routing are OS/browser dependent. */
export class BrowserLocalTts {
  private voices: SpeechSynthesisVoice[] = [];

  async load(): Promise<void> {
    if (!('speechSynthesis' in globalThis)) throw new Error('Speech synthesis is unavailable in this browser');
    this.voices = await new Promise((resolve) => {
      const current = speechSynthesis.getVoices();
      if (current.length) return resolve(current.filter((voice) => voice.localService));
      const timeout = window.setTimeout(() => resolve(speechSynthesis.getVoices().filter((voice) => voice.localService)), 1200);
      speechSynthesis.addEventListener('voiceschanged', () => {
        window.clearTimeout(timeout);
        resolve(speechSynthesis.getVoices().filter((voice) => voice.localService));
      }, { once: true });
    });
  }

  getAvailableVoices(): SpeechSynthesisVoice[] { return this.voices; }

  speak(text: string, language: string): void {
    const voice = this.voices.find((candidate) => candidate.lang.toLowerCase().startsWith(language.toLowerCase()));
    if (!voice) throw new Error(`No browser-reported local voice is installed for ${language}`);
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.voice = voice;
    utterance.lang = voice.lang;
    speechSynthesis.speak(utterance);
  }

  stop(): void { speechSynthesis.cancel(); }
}
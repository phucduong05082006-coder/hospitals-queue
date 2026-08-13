/**
 * speech.js — wraps the Web Speech API to announce called numbers.
 * Falls back silently (no crash) if the browser doesn't support it.
 */

const SpeechAnnouncer = (() => {

  const supported = 'speechSynthesis' in window;

  function getSettings() {
    const s = DataManager.getSettings();
    return {
      enabled: s.soundEnabled !== false,
      volume: typeof s.soundVolume === 'number' ? s.soundVolume : 0.8
    };
  }

  function pickVoice() {
    if (!supported) return null;
    const voices = window.speechSynthesis.getVoices();
    return voices.find(v => v.lang && v.lang.toLowerCase().startsWith('vi')) || voices[0] || null;
  }

  function speak(text) {
    const { enabled, volume } = getSettings();
    if (!supported || !enabled) return;
    try {
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.lang = 'vi-VN';
      utter.rate = 0.9;
      utter.volume = volume;
      const voice = pickVoice();
      if (voice) utter.voice = voice;
      window.speechSynthesis.speak(utter);
    } catch (e) {
      console.warn('SpeechAnnouncer: speak failed', e);
    }
  }

  function announceCall(ticketNumber, room) {
    speak(`Mời bệnh nhân có số ${spellNumber(ticketNumber)} đến phòng khám số ${room.replace(/\D/g, '')}.`);
  }

  // Spell out ticket like "A023" -> "A không hai ba" is unnatural;
  // instead read digits naturally: "A 023" -> "A, số không trăm hai mươi ba"
  function spellNumber(ticketNumber) {
    const letter = ticketNumber.charAt(0);
    const digits = ticketNumber.slice(1);
    return `${letter}, số ${parseInt(digits, 10)}`;
  }

  function setEnabled(val) {
    const s = DataManager.getSettings();
    s.soundEnabled = val;
    DataManager.saveSettings(s);
  }

  function setVolume(val) {
    const s = DataManager.getSettings();
    s.soundVolume = val;
    DataManager.saveSettings(s);
  }

  if (supported) {
    // Preload voices (Chrome loads them async)
    window.speechSynthesis.onvoiceschanged = () => pickVoice();
  }

  return { supported, speak, announceCall, setEnabled, setVolume, getSettings };
})();

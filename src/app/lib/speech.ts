// Pronunciation with the browser's built-in speech synthesis. No server calls.

export function speechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof SpeechSynthesisUtterance !== 'undefined'
}

function pickVoice(lang: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices()
  const lower = lang.toLowerCase()
  return voices.find((v) => v.lang.toLowerCase() === lower) ?? voices.find((v) => v.lang.toLowerCase().startsWith(lower.split('-')[0]))
}

/** Speaks the text in the deck's language. Returns false if the browser cannot speak. */
export function speak(text: string, lang: string): boolean {
  if (!speechSupported()) return false
  const synth = window.speechSynthesis
  synth.cancel()
  // Drop a trailing reading hint such as "(konnichiwa)" before speaking.
  const spoken = text.replace(/\s*\([^)]*\)\s*$/, '').trim() || text
  const utterance = new SpeechSynthesisUtterance(spoken)
  utterance.lang = lang
  const voice = pickVoice(lang)
  if (voice) utterance.voice = voice
  utterance.rate = 0.85
  synth.speak(utterance)
  return true
}

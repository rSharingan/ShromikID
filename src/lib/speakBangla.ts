/** Speaks a short Bangla message at a slower rate when browser speech is available. */
export function speakBangla(text: string): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
    return false
  }

  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = 'bn-BD'
  utterance.rate = 0.82
  utterance.pitch = 1
  utterance.volume = 1

  const voices = window.speechSynthesis.getVoices()
  utterance.voice = voices.find((voice) => voice.lang.toLowerCase() === 'bn-bd')
    ?? voices.find((voice) => voice.lang.toLowerCase().startsWith('bn-'))
    ?? null

  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(utterance)
  return true
}
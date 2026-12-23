import { useCallback, useEffect, useRef, useState } from 'react'
import type { SpeechRecognitionLike, VoiceStatus } from '../types/voice'

function getRecognitionConstructor(): (new () => SpeechRecognitionLike) | undefined {
  if (typeof window === 'undefined') return undefined
  return window.SpeechRecognition ?? window.webkitSpeechRecognition
}

/** Starts a single Bangla recognition session only after startListening is called. */
export function useVoiceRecognition() {
  const [status, setStatus] = useState<VoiceStatus>(() => getRecognitionConstructor() ? 'idle' : 'unsupported')
  const [transcript, setTranscript] = useState('')
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null)
  const hasResultRef = useRef(false)
  const cancelledRef = useRef(false)

  const startListening = useCallback(() => {
    const Recognition = getRecognitionConstructor()
    if (!Recognition) {
      setStatus('unsupported')
      return
    }

    try {
      recognitionRef.current?.abort()
      const recognition = new Recognition()
      recognition.lang = 'bn-BD'
      recognition.continuous = false
      recognition.interimResults = false
      recognition.maxAlternatives = 1
      hasResultRef.current = false
      cancelledRef.current = false
      setTranscript('')
      setStatus('listening')

      recognition.onresult = (event) => {
        if (recognitionRef.current !== recognition || cancelledRef.current) return
        const recognized = event.results[0]?.[0]?.transcript?.trim() ?? ''
        if (!recognized) return
        hasResultRef.current = true
        setTranscript(recognized)
        setStatus('processing')
      }

      recognition.onerror = (event) => {
        if (recognitionRef.current !== recognition || cancelledRef.current) return
        recognitionRef.current = null
        if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
          setStatus('permission-denied')
          return
        }
        setStatus('error')
      }

      recognition.onend = () => {
        if (recognitionRef.current !== recognition) return
        recognitionRef.current = null
        if (cancelledRef.current) return
        setStatus(hasResultRef.current ? 'success' : 'error')
      }

      recognitionRef.current = recognition
      recognition.start()
    } catch (error) {
      setStatus(error instanceof DOMException && error.name === 'NotAllowedError' ? 'permission-denied' : 'error')
    }
  }, [])

  const stopListening = useCallback(() => {
    cancelledRef.current = true
    recognitionRef.current?.abort()
    recognitionRef.current = null
    setStatus((current) => current === 'unsupported' ? current : 'idle')
  }, [])

  useEffect(() => () => {
    cancelledRef.current = true
    recognitionRef.current?.abort()
  }, [])

  return {
    isSupported: Boolean(getRecognitionConstructor()),
    status,
    transcript,
    startListening,
    stopListening,
  }
}

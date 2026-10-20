import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useNavigate } from 'react-router-dom'
import { parseVoiceCommand, getLocationLabel, getSkillLabel } from '../lib/voiceIntent'
import { speakBangla } from '../lib/speakBangla'
import { useVoiceRecognition } from '../hooks/useVoiceRecognition'
import type { ParsedVoiceCommand, VoiceIntent, VoiceStatus } from '../types/voice'
import SpeakButton from './SpeakButton'
import { Mic } from 'lucide-react'

interface VoiceControlProps {
  onCommand?: (command: ParsedVoiceCommand) => void
  className?: string
}

const STATUS_MESSAGES: Record<VoiceStatus, string> = {
  idle: 'চাপ দিয়ে বলুন',
  listening: 'শুনছি...',
  processing: 'আপনার কথা বুঝছি...',
  success: '',
  error: 'দুঃখিত, আমি বুঝতে পারিনি। আবার বলুন বা নিচের button ব্যবহার করুন।',
  'permission-denied': 'মাইক্রোফোন ব্যবহারের অনুমতি দিন।',
  unsupported: 'আপনার ব্রাউজারে voice command সমর্থন করছে না।',
}

const QUICK_ACTIONS: { intent: VoiceIntent; label: string }[] = [
  { intent: 'FIND_JOB', label: 'কাজ খুঁজুন' },
  { intent: 'CHECK_INCOME', label: 'আয়ের হিসাব' },
  { intent: 'VIEW_PROFILE', label: 'আমার প্রোফাইল' },
  { intent: 'HELP', label: 'সাহায্য' },
  { intent: 'EMERGENCY', label: 'জরুরি সাহায্য' },
  { intent: 'REPEAT', label: 'আবার শুনুন' },
  { intent: 'GO_HOME', label: 'হোমে যান' },
  { intent: 'GO_BACK', label: 'পেছনে যান' },
]

export default function VoiceControl({ onCommand, className = '' }: VoiceControlProps) {
  const navigate = useNavigate()
  const { isSupported, status, transcript, startListening, stopListening } = useVoiceRecognition()
  const [typedCommand, setTypedCommand] = useState('')
  const [command, setCommand] = useState<ParsedVoiceCommand | null>(null)
  const [manualError, setManualError] = useState('')
  const lastSpokenRef = useRef('')
  const transcriptHandlerRef = useRef<(value: string) => void>(() => undefined)

  const handleTranscript = (value: string) => {
    const parsed = parseVoiceCommand(value)
    setCommand(parsed)
    setManualError(parsed.intent === 'UNKNOWN' ? STATUS_MESSAGES.error : '')
    if (parsed.intent === 'UNKNOWN') return
    if (parsed.intent === 'FIND_JOB') {
      lastSpokenRef.current = parsed.location && parsed.skill
        ? `আপনি কি ${getLocationLabel(parsed.location)} ${getSkillLabel(parsed.skill)} কাজ খুঁজছেন?`
        : 'আপনি কি কাজ খুঁজতে চান?'
      return
    }
    runAction(parsed)
  }

  transcriptHandlerRef.current = handleTranscript

  useEffect(() => {
    if (status === 'success' && transcript) transcriptHandlerRef.current(transcript)
  }, [status, transcript])

  useEffect(() => {
    if (status !== 'listening') return
    const stopOnEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') stopListening()
    }
    window.addEventListener('keydown', stopOnEscape)
    return () => window.removeEventListener('keydown', stopOnEscape)
  }, [status, stopListening])

  function runAction(parsed: ParsedVoiceCommand) {
    if (onCommand) {
      onCommand(parsed)
      return
    }

    switch (parsed.intent) {
      case 'CHECK_INCOME':
        navigate('/worker/dashboard')
        break
      case 'VIEW_PROFILE':
        navigate('/worker/profile')
        break
      case 'HELP':
        navigate('/how-it-works')
        break
      case 'EMERGENCY':
        navigate('/emergency')
        break
      case 'REPEAT':
        speakBangla(lastSpokenRef.current || 'আবার বলুন।')
        break
      case 'GO_HOME':
        navigate('/')
        break
      case 'GO_BACK':
        navigate(-1)
        break
      default:
        break
    }
  }

  function handleActionButton(intent: VoiceIntent) {
    const action = { intent, transcript: '', skill: null, location: null } as ParsedVoiceCommand
    setCommand(action)
    setManualError('')
    if (intent === 'FIND_JOB') {
      lastSpokenRef.current = 'আপনি কি কাজ খুঁজতে চান?'
      return
    }
    runAction(action)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = typedCommand.trim()
    if (!value) return
    handleTranscript(value)
  }

  function confirmJobSearch() {
    if (!command) return
    if (onCommand) {
      onCommand(command)
      return
    }
    const params = new URLSearchParams()
    if (command.location) params.set('location', command.location)
    if (command.skill) params.set('skill', command.skill)
    const query = params.toString()
    navigate(query ? `/jobs?${query}` : '/jobs')
  }

  const statusMessage = manualError || (status === 'unsupported' ? STATUS_MESSAGES.unsupported : STATUS_MESSAGES[status])
  const isFindingJob = command?.intent === 'FIND_JOB'
  const confirmationText = command?.location && command.skill
    ? `আপনি কি ${getLocationLabel(command.location)} ${getSkillLabel(command.skill)} কাজ খুঁজছেন?`
    : 'আপনি কি কাজ খুঁজতে চান?'

  return (
    <section className={`w-full max-w-2xl rounded-xl border border-emerald-200 bg-white p-5 shadow-sm sm:p-7 ${className}`} aria-labelledby="voice-control-title">
      <div className="space-y-2">
        <h2 id="voice-control-title" className="text-xl font-bold text-slate-900">কথা বলে ব্যবহার করুন</h2>
        <p className="text-sm text-slate-700">মাইক্রোফোন চালু করতে নিচের বোতাম চাপুন। অডিও এই সাইটে সংরক্ষণ করা হয় না; স্বীকৃতি ব্রাউজারের voice service দিয়ে হতে পারে।</p>
      </div>

      <div className="mt-5">
        <button
          type="button"
          onClick={() => {
            setCommand(null)
            setManualError('')
            if (status === 'listening') stopListening()
            else startListening()
          }}
          disabled={!isSupported}
          aria-label="ভয়েস কমান্ড দিতে চাপুন"
          aria-pressed={status === 'listening'}
          className="flex min-h-16 w-full items-center justify-center gap-3 rounded-xl bg-emerald-700 px-5 py-4 text-lg font-bold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-500 sm:min-h-20 sm:text-xl"
        >
          <Mic size={22} aria-hidden="true" />
          <span>{status === 'listening' ? 'শুনছি...' : STATUS_MESSAGES[status] || 'চাপ দিয়ে বলুন'}</span>
        </button>
      </div>

      <p className="mt-3 min-h-12 text-base font-medium text-slate-800" role="status" aria-live="polite">
        {statusMessage}
        {status === 'success' && !manualError && transcript && <span className="block">আপনি বলেছেন: “{transcript}”</span>}
        {!isSupported && <span className="mt-1 block">আপনার ব্রাউজারে voice command সমর্থন করছে না। নিচের button ব্যবহার করুন।</span>}
      </p>

      {isFindingJob && (
        <div className="mt-4 rounded-lg border border-emerald-300 bg-emerald-50 p-4" aria-live="polite">
          <p className="text-lg font-bold text-slate-900">{confirmationText}</p>
          {command?.transcript && <SpeakButton text={confirmationText} className="mt-3" />}
          <div className="mt-4 flex flex-col gap-3 sm:flex-row">
            <button type="button" onClick={confirmJobSearch} className="min-h-12 rounded-lg bg-emerald-700 px-5 py-3 font-bold text-white hover:bg-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">হ্যাঁ, খুঁজুন</button>
            <button type="button" onClick={() => { setCommand(null); setTypedCommand(''); setManualError('') }} className="min-h-12 rounded-lg border border-slate-400 px-5 py-3 font-bold text-slate-800 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700">না, আবার বলি</button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit} className="mt-5 flex flex-col gap-3 sm:flex-row">
        <label className="sr-only" htmlFor="voice-command-text">কথা লিখে কমান্ড দিন</label>
        <input
          id="voice-command-text"
          type="text"
          value={typedCommand}
          onChange={(event) => setTypedCommand(event.target.value)}
          placeholder="কথা লিখুন, যেমন: কাজ খুঁজি"
          className="min-h-12 min-w-0 flex-1 rounded-lg border border-slate-400 px-4 py-3 text-base text-slate-900 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
        />
        <button type="submit" className="min-h-12 rounded-lg border border-emerald-700 px-5 py-3 font-bold text-emerald-800 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">কমান্ড চালান</button>
      </form>

      <div className="mt-6 border-t border-slate-200 pt-5">
        <h3 className="text-base font-bold text-slate-900">বোতাম দিয়ে ব্যবহার করুন</h3>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {QUICK_ACTIONS.map(({ intent, label }) => (
            <button key={intent} type="button" onClick={() => handleActionButton(intent)} className="min-h-12 rounded-lg border border-slate-300 px-3 py-3 text-sm font-semibold text-slate-800 hover:border-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
              {label}
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}
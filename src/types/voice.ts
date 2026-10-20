export type VoiceIntent =
  | 'FIND_JOB'
  | 'CHECK_INCOME'
  | 'VIEW_PROFILE'
  | 'HELP'
  | 'EMERGENCY'
  | 'REPEAT'
  | 'GO_HOME'
  | 'GO_BACK'
  | 'UNKNOWN'

export type VoiceSkill =
  | 'mason'
  | 'electrician'
  | 'plumber'
  | 'painter'
  | 'tile_worker'
  | 'rod_worker'
  | 'driver'
  | 'domestic_worker'
  | 'delivery_rider'

export type VoiceLocation =
  | 'dhaka'
  | 'gazipur'
  | 'savar'
  | 'mirpur'
  | 'uttara'
  | 'narayanganj'
  | 'chattogram'
  | 'khulna'

export interface ParsedVoiceCommand {
  intent: VoiceIntent
  transcript: string
  skill: VoiceSkill | null
  location: VoiceLocation | null
}

export type VoiceStatus =
  | 'idle'
  | 'listening'
  | 'processing'
  | 'success'
  | 'error'
  | 'permission-denied'
  | 'unsupported'

export interface SpeechRecognitionResultLike extends ArrayLike<{ transcript: string }> {}

export interface SpeechRecognitionEventLike {
  results: ArrayLike<SpeechRecognitionResultLike>
}

export interface SpeechRecognitionErrorLike {
  error: string
}

export interface SpeechRecognitionLike {
  lang: string
  continuous: boolean
  interimResults: boolean
  maxAlternatives: number
  onresult: ((event: SpeechRecognitionEventLike) => void) | null
  onerror: ((event: SpeechRecognitionErrorLike) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
  abort: () => void
}

declare global {
  interface Window {
    SpeechRecognition?: new () => SpeechRecognitionLike
    webkitSpeechRecognition?: new () => SpeechRecognitionLike
  }
}
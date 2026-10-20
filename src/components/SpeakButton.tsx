import { Volume2 } from 'lucide-react'
import { speakBangla } from '../lib/speakBangla'

interface SpeakButtonProps {
  text: string
  className?: string
}

export default function SpeakButton({ text, className = '' }: SpeakButtonProps) {
  return (
    <button
      type="button"
      onClick={() => speakBangla(text)}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-emerald-700 px-4 py-2 font-semibold text-emerald-800 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${className}`}
      aria-label="লেখাটি বাংলায় শুনুন"
    >
      <Volume2 aria-hidden="true" size={20} />
      <span>শুনুন</span>
    </button>
  )
}
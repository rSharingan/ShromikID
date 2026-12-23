import { useRef, useState } from 'react'
import { Mic, X } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import VoiceControl from './VoiceControl'

export default function VoiceAssistant() {
  const location = useLocation()
  return <AssistantButton key={location.key} />
}

function AssistantButton() {
  const dialog = useRef<HTMLDialogElement>(null)
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        aria-label="ভয়েস সহায়ক খুলুন"
        title="ভয়েস সহায়ক"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => {
          dialog.current?.showModal()
          setOpen(true)
        }}
        className="fixed bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 z-40 grid h-12 w-12 place-items-center rounded-full bg-emerald-700 text-white shadow-lg ring-2 ring-white transition-colors hover:bg-emerald-800 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-4 focus-visible:outline-emerald-600 sm:right-6"
      >
        <Mic size={23} aria-hidden="true" />
      </button>
      <dialog
        ref={dialog}
        aria-label="ভয়েস সহায়ক"
        onClose={() => setOpen(false)}
        onClick={event => {
          if (event.target === event.currentTarget) dialog.current?.close()
        }}
        className="fixed inset-auto bottom-[calc(1rem+env(safe-area-inset-bottom))] right-4 m-0 max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto overscroll-contain rounded-xl bg-white p-0 shadow-2xl backdrop:bg-slate-950/30 sm:right-6"
      >
        <button type="button" aria-label="বন্ধ করুন" onClick={() => dialog.current?.close()}
          className="absolute right-2 top-2 grid h-10 w-10 place-items-center rounded-full text-slate-700 hover:bg-slate-100">
          <X size={20} aria-hidden="true" />
        </button>
        {open && <VoiceControl className="sm:p-5" />}
      </dialog>
    </>
  )
}

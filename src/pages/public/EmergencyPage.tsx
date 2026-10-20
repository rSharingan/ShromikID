import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import PublicLayout from '../../components/layouts/PublicLayout'

const HOLD_DURATION_MS = 2000

export default function EmergencyPage() {
  const [confirmed, setConfirmed] = useState(false)
  const [secondsLeft, setSecondsLeft] = useState(2)
  const holdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const holdStartedRef = useRef(0)

  function cancelHold() {
    if (holdTimerRef.current) clearTimeout(holdTimerRef.current)
    if (countdownRef.current) clearInterval(countdownRef.current)
    holdTimerRef.current = null
    countdownRef.current = null
    setSecondsLeft(2)
  }

  function startHold() {
    if (confirmed || holdTimerRef.current) return
    holdStartedRef.current = Date.now()
    setSecondsLeft(2)
    countdownRef.current = setInterval(() => {
      setSecondsLeft(Math.max(1, Math.ceil((HOLD_DURATION_MS - (Date.now() - holdStartedRef.current)) / 1000)))
    }, 100)
    holdTimerRef.current = setTimeout(() => {
      setConfirmed(true)
      cancelHold()
    }, HOLD_DURATION_MS)
  }

  return (
    <PublicLayout>
      <main className="min-h-screen bg-slate-50 px-4 py-10">
        <section className="mx-auto max-w-xl rounded-xl border border-red-200 bg-white p-6 shadow-sm sm:p-8" aria-labelledby="emergency-title">
          <h1 id="emergency-title" className="text-2xl font-bold text-slate-950">জরুরি সাহায্য</h1>
          <p className="mt-3 text-base text-slate-800">ভয়েস কমান্ডে কোনো বার্তা পাঠানো হয়নি। সাহায্য চাইতে নিচের বোতামটি ২ সেকেন্ড চেপে ধরুন।</p>

          {!confirmed ? (
            <button
              type="button"
              onPointerDown={startHold}
              onPointerUp={cancelHold}
              onPointerCancel={cancelHold}
              onPointerLeave={cancelHold}
              onKeyDown={(event) => {
                if ((event.key === 'Enter' || event.key === ' ') && !event.repeat) startHold()
              }}
              onKeyUp={(event) => {
                if (event.key === 'Enter' || event.key === ' ') cancelHold()
              }}
              className="mt-6 min-h-16 w-full touch-none select-none rounded-lg bg-red-700 px-5 py-4 text-lg font-bold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-red-600"
              aria-label="জরুরি সাহায্য নিশ্চিত করতে ২ সেকেন্ড চেপে ধরুন"
            >
              {holdTimerRef.current ? `${secondsLeft} সেকেন্ড চেপে রাখুন` : '২ সেকেন্ড চেপে ধরে নিশ্চিত করুন'}
            </button>
          ) : (
            <div className="mt-6 space-y-4" role="status" aria-live="polite">
              <p className="font-bold text-slate-900">এখন সাহায্যের জন্য একটি পদক্ষেপ বেছে নিন।</p>
              <a href="tel:999" className="flex min-h-14 items-center justify-center rounded-lg bg-red-700 px-5 py-3 text-lg font-bold text-white hover:bg-red-800 focus-visible:outline focus-visible:outline-4 focus-visible:outline-offset-2 focus-visible:outline-red-600">৯৯৯ নম্বরে কল করুন</a>
              <button type="button" onClick={() => setConfirmed(false)} className="min-h-12 w-full rounded-lg border border-slate-400 px-5 py-3 font-semibold text-slate-800 hover:bg-slate-100 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-700">ফিরে যান</button>
            </div>
          )}

          <Link to="/" className="mt-6 inline-flex min-h-12 items-center font-semibold text-emerald-800 underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2">হোমে ফিরুন</Link>
        </section>
      </main>
    </PublicLayout>
  )
}
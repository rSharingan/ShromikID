import { useState } from 'react'
import PublicLayout from '../../components/layouts/PublicLayout'
import VoiceControl from '../../components/VoiceControl'
import { parseVoiceCommand, VOICE_COMMAND_PHRASES } from '../../lib/voiceIntent'
import type { ParsedVoiceCommand } from '../../types/voice'

const INTENT_LABELS: Record<string, string> = {
  FIND_JOB: 'কাজ খুঁজুন',
  CHECK_INCOME: 'আয়ের হিসাব',
  VIEW_PROFILE: 'প্রোফাইল',
  HELP: 'সাহায্য',
  EMERGENCY: 'জরুরি সাহায্য',
  REPEAT: 'আবার শুনুন',
  GO_HOME: 'হোমে যান',
  GO_BACK: 'পেছনে যান',
  UNKNOWN: 'চেনা যায়নি',
}

export default function VoiceDemoPage() {
  const [lastCommand, setLastCommand] = useState<ParsedVoiceCommand | null>(null)

  function testPhrase(phrase: string) {
    setLastCommand(parseVoiceCommand(phrase))
  }

  function showCommand(command: ParsedVoiceCommand) {
    setLastCommand(command)
  }

  return (
    <PublicLayout>
      <main className="min-h-screen bg-slate-50 px-4 py-8 sm:py-12">
        <div className="mx-auto max-w-5xl space-y-8">
          <header>
            <h1 className="text-3xl font-bold text-slate-950">বাংলা ভয়েস কমান্ড</h1>
            <p className="mt-2 text-base text-slate-700">কথা বলে বা নিচের উদাহরণ চাপ দিয়ে কমান্ড পরীক্ষা করুন।</p>
          </header>

          <VoiceControl onCommand={showCommand} />

          {lastCommand && (
            <section className="rounded-xl border border-slate-300 bg-white p-5" aria-live="polite">
              <h2 className="text-lg font-bold text-slate-900">চেনা কমান্ড</h2>
              <p className="mt-2 text-slate-800">ধরন: {INTENT_LABELS[lastCommand.intent]} ({lastCommand.intent})</p>
              <p className="text-slate-800">কথা: {lastCommand.transcript || 'বোতাম থেকে নির্বাচন'}</p>
              <p className="text-slate-800">পেশা: {lastCommand.skill ?? 'নির্বাচন নেই'} · এলাকা: {lastCommand.location ?? 'নির্বাচন নেই'}</p>
            </section>
          )}

          <section className="space-y-4" aria-labelledby="phrase-list-title">
            <h2 id="phrase-list-title" className="text-xl font-bold text-slate-950">পরীক্ষার বাক্য</h2>
            {Object.entries(VOICE_COMMAND_PHRASES).map(([intent, phrases]) => (
              <div key={intent} className="border-t border-slate-300 py-4">
                <h3 className="mb-3 font-bold text-slate-900">{INTENT_LABELS[intent]} ({intent})</h3>
                <div className="flex flex-wrap gap-2">
                  {phrases.map((phrase) => (
                    <button key={phrase} type="button" onClick={() => testPhrase(phrase)} className="min-h-12 rounded-lg border border-slate-300 bg-white px-4 py-2 text-left text-slate-800 hover:border-emerald-700 hover:bg-emerald-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700">
                      {phrase}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </section>
        </div>
      </main>
    </PublicLayout>
  )
}
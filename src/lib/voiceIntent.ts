import type { ParsedVoiceCommand, VoiceIntent, VoiceLocation, VoiceSkill } from '../types/voice'

export const VOICE_COMMAND_PHRASES: Record<Exclude<VoiceIntent, 'UNKNOWN'>, readonly string[]> = {
  FIND_JOB: ['কাজ খুঁজি', 'চাকরি চাই', 'কাজ দেখাও', 'কাজ খুঁজে দাও', 'আমার জন্য কাজ খুঁজো', 'কাছাকাছি কাজ দেখাও'],
  CHECK_INCOME: ['আমার আয়', 'কত টাকা পেয়েছি', 'আমার বেতন', 'এই মাসের আয়', 'আয়ের হিসাব দেখাও'],
  VIEW_PROFILE: ['আমার প্রোফাইল', 'আমার দক্ষতা', 'আমার তথ্য দেখাও', 'আমার আইডি দেখাও'],
  HELP: ['সাহায্য চাই', 'হেল্প', 'কীভাবে ব্যবহার করব', 'আমাকে সাহায্য করুন'],
  EMERGENCY: ['জরুরি সাহায্য', 'বিপদে আছি', 'বাঁচাও', 'সাহায্য দরকার'],
  REPEAT: ['আবার বলো', 'পুনরায় বলো', 'আবার শুনাও'],
  GO_HOME: ['হোমে যাও', 'শুরুতে যাও', 'হোম পেজ'],
  GO_BACK: ['পেছনে যাও', 'আগের পেজে যাও', 'ফিরে যাও'],
}

const SKILL_PHRASES: Record<VoiceSkill, readonly string[]> = {
  mason: ['রাজমিস্ত্রি'],
  electrician: ['ইলেকট্রিশিয়ান', 'ইলেকট্রিশিয়ান'],
  plumber: ['প্লাম্বার'],
  painter: ['রংমিস্ত্রি'],
  tile_worker: ['টাইলস মিস্ত্রি'],
  rod_worker: ['রডমিস্ত্রি'],
  driver: ['ড্রাইভার'],
  domestic_worker: ['গৃহকর্মী'],
  delivery_rider: ['ডেলিভারি রাইডার'],
}

const LOCATION_PHRASES: Record<VoiceLocation, readonly string[]> = {
  dhaka: ['ঢাকা'],
  gazipur: ['গাজীপুর'],
  savar: ['সাভার'],
  mirpur: ['মিরপুর'],
  uttara: ['উত্তরা'],
  narayanganj: ['নারায়ণগঞ্জ', 'নারায়ণগঞ্জ'],
  chattogram: ['চট্টগ্রাম'],
  khulna: ['খুলনা'],
}

const SKILL_SEARCH_TERMS: Record<VoiceSkill, readonly string[]> = {
  mason: ['রাজমিস্ত্রি', 'mason'],
  electrician: ['ইলেকট্রিশিয়ান', 'ইলেকট্রিশিয়ান', 'electrician'],
  plumber: ['প্লাম্বার', 'plumber', 'প্লাম্বিং'],
  painter: ['রংমিস্ত্রি', 'painter', 'পেইন্টার'],
  tile_worker: ['টাইলস মিস্ত্রি', 'টাইলস', 'tile worker'],
  rod_worker: ['রডমিস্ত্রি', 'রড', 'rod worker'],
  driver: ['ড্রাইভার', 'driver'],
  domestic_worker: ['গৃহকর্মী', 'domestic worker'],
  delivery_rider: ['ডেলিভারি রাইডার', 'delivery rider'],
}

const LOCATION_SEARCH_TERMS: Record<VoiceLocation, readonly string[]> = {
  dhaka: ['ঢাকা', 'dhaka'],
  gazipur: ['গাজীপুর', 'gazipur'],
  savar: ['সাভার', 'savar'],
  mirpur: ['মিরপুর', 'mirpur'],
  uttara: ['উত্তরা', 'uttara'],
  narayanganj: ['নারায়ণগঞ্জ', 'নারায়ণগঞ্জ', 'narayanganj'],
  chattogram: ['চট্টগ্রাম', 'chattogram', 'chittagong'],
  khulna: ['খুলনা', 'khulna'],
}

const normalizeTranscript = (transcript: string): string =>
  transcript
    .normalize('NFC')
    .toLocaleLowerCase('bn-BD')
    .replace(/[।!?.,;:]/gu, ' ')
    .replace(/\s+/gu, ' ')
    .trim()

function findPhrase<T extends string>(transcript: string, phrases: Record<T, readonly string[]>): T | null {
  for (const [key, alternatives] of Object.entries(phrases) as [T, readonly string[]][]) {
    if (alternatives.some((phrase) => transcript.includes(normalizeTranscript(phrase)))) return key
  }

  return null
}

/** Detects one supported command from a Bangla transcript without network or AI calls. */
export function detectVoiceIntent(transcript: string): VoiceIntent {
  const normalized = normalizeTranscript(transcript)
  return findPhrase(normalized, VOICE_COMMAND_PHRASES) ?? 'UNKNOWN'
}

/** Extracts supported profession and location slugs from a transcript. */
export function extractVoiceDetails(transcript: string): Pick<ParsedVoiceCommand, 'skill' | 'location'> {
  const normalized = normalizeTranscript(transcript)

  return {
    skill: findPhrase(normalized, SKILL_PHRASES),
    location: findPhrase(normalized, LOCATION_PHRASES),
  }
}

/** Parses a transcript into a deterministic intent and optional search filters. */
export function parseVoiceCommand(transcript: string): ParsedVoiceCommand {
  return {
    intent: detectVoiceIntent(transcript),
    transcript: transcript.trim(),
    ...extractVoiceDetails(transcript),
  }
}

export function getSkillSearchTerms(skill: string): readonly string[] {
  return SKILL_SEARCH_TERMS[skill as VoiceSkill] ?? [skill]
}

export function getLocationSearchTerms(location: string): readonly string[] {
  return LOCATION_SEARCH_TERMS[location as VoiceLocation] ?? [location]
}

export function getSkillLabel(skill: VoiceSkill): string {
  const labels: Record<VoiceSkill, string> = {
    mason: 'রাজমিস্ত্রির',
    electrician: 'ইলেকট্রিশিয়ানের',
    plumber: 'প্লাম্বারের',
    painter: 'রংমিস্ত্রির',
    tile_worker: 'টাইলস মিস্ত্রির',
    rod_worker: 'রডমিস্ত্রির',
    driver: 'ড্রাইভারের',
    domestic_worker: 'গৃহকর্মীর',
    delivery_rider: 'ডেলিভারি রাইডারের',
  }
  return labels[skill]
}

export function getLocationLabel(location: VoiceLocation): string {
  const labels: Record<VoiceLocation, string> = {
    dhaka: 'ঢাকায়',
    gazipur: 'গাজীপুরে',
    savar: 'সাভারে',
    mirpur: 'মিরপুরে',
    uttara: 'উত্তরায়',
    narayanganj: 'নারায়ণগঞ্জে',
    chattogram: 'চট্টগ্রামে',
    khulna: 'খুলনায়',
  }
  return labels[location]
}
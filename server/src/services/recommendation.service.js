import prisma from '../lib/prisma.js';
import {
  TRADES,
  DOMAINS,
  matchesTrade,
  normalizeText,
  normalizeLocationKey,
  toAsciiDigits,
} from '../lib/trades.js';

// Generic words excluded from keyword-overlap matching so unrelated professions
// never leak into a worker's hard-filtered feed.
const GENERIC_SKILL_STOPWORDS = new Set([
  'কাজ', 'কাজের', 'দক্ষ', 'অভিজ্ঞ', 'মিস্ত্রি', 'কর্মী', 'টেকনিশিয়ান', 'টেকনিশিয়ান',
  'অপারেটর', 'সিনিয়র', 'সিনিয়র', 'জুনিয়র', 'জুনিয়র', 'মাস্টার', 'মেকার',
  'সহকারী', 'প্রধান', 'ইন্ডাস্ট্রিয়াল', 'ইন্ডাস্ট্রিয়াল', 'বাণিজ্যিক', 'কমার্শিয়াল',
  'সেটআপ', 'স্থাপন', 'চালনা', 'ব্যবহার', 'মেরামত', 'রক্ষণাবেক্ষণ', 'মেইনটেন্যান্স',
  'ট্রাবলশুটিং', 'কন্ট্রোল', 'কোয়ালিটি', 'কোয়ালিটি', 'ফিনিশিং', 'সংযোগ', 'সার্ভিসিং',
  'ডায়াগনস্টিক', 'ডায়াগনস্টিক', 'ইনস্টলেশন', 'প্রজেক্ট', 'সাধারণ', 'সকল', 'আবশ্যক',
  'work', 'worker', 'senior', 'junior', 'master', 'maker', 'assistant', 'chief',
  'industrial', 'commercial', 'setup', 'install', 'installation', 'repair',
  'maintenance', 'control', 'quality', 'finishing', 'operator', 'technician',
  'specialist', 'helper', 'experience', 'experienced', 'system', 'systems',
  'service', 'services', 'board', 'machine', 'line', 'level', 'basic', 'expert',
  'and', 'the', 'for', 'with',
]);

const BENGALI_DIGITS = ['০', '১', '২', '৩', '৪', '৫', '৬', '৭', '৮', '৯'];
const toBn = (num) => String(num).replace(/\d/g, (d) => BENGALI_DIGITS[Number(d)]);

function tokenizeMeaningfulTerms(text) {
  const norm = normalizeText(text);
  if (!norm) return [];
  // Keep Bengali/English word tokens (including hyphenated terms like 3-phase / ৩-ফেজ)
  const rawTokens = norm
    .replace(/[,/()•:;'"!?।[\]{}]+/g, ' ')
    .split(/\s+/)
    .map((t) => t.trim())
    .filter((t) => t.length >= 3);

  const unique = new Set();
  for (const token of rawTokens) {
    if (!GENERIC_SKILL_STOPWORDS.has(token)) {
      unique.add(token);
    }
  }
  return Array.from(unique);
}

/**
 * Determine which professional domains belong to a worker profile.
 * Separates primary domains (from occupation) and secondary domains (from skills/training).
 */
export function detectWorkerDomains(profile) {
  const primaryDomains = new Set();
  const secondaryDomains = new Set();

  if (!profile) return { primaryDomains, secondaryDomains, allDomains: new Set() };

  const occupation = normalizeText(profile.occupation);
  if (occupation) {
    for (const [domainId, def] of Object.entries(DOMAINS)) {
      if (def.pattern.test(occupation)) {
        primaryDomains.add(domainId);
      }
    }
  }

  const skillTexts = (profile.skills || []).map((s) => normalizeText(s?.name)).filter(Boolean);
  for (const text of skillTexts) {
    for (const [domainId, def] of Object.entries(DOMAINS)) {
      if (def.pattern.test(text)) {
        secondaryDomains.add(domainId);
      }
    }
  }

  const allDomains = new Set([...primaryDomains, ...secondaryDomains]);
  return { primaryDomains, secondaryDomains, allDomains };
}

/**
 * Map a permanent job's category (and optionally title) to domain IDs.
 */
export function detectJobCategoryDomains(job) {
  const matched = new Set();
  const cat = normalizeText(job?.category);
  if (!cat) return matched;

  for (const [domainId, def] of Object.entries(DOMAINS)) {
    if (def.categories.some((c) => normalizeText(c) === cat)) {
      matched.add(domainId);
    }
  }

  // Fallback: match category string against domain regex if a custom category name was entered
  if (matched.size === 0) {
    for (const [domainId, def] of Object.entries(DOMAINS)) {
      if (def.pattern.test(cat)) {
        matched.add(domainId);
      }
    }
  }

  return matched;
}

/**
 * Find specific worker skill phrases/tokens that appear in a job's title/description/requirements.
 */
export function findMatchedSkills(profile, job) {
  const skills = profile?.skills || [];
  if (!skills.length) return [];

  const haystack = normalizeText([job.title, job.description, job.requirements].filter(Boolean).join(' '));
  if (!haystack) return [];

  const matched = [];
  for (const skill of skills) {
    const rawName = typeof skill?.name === 'string' ? skill.name.trim() : '';
    if (!rawName) continue;
    const normName = normalizeText(rawName);

    if (normName.length >= 3 && !GENERIC_SKILL_STOPWORDS.has(normName) && haystack.includes(normName)) {
      matched.push({ name: rawName, isVerified: Boolean(skill.isVerified), exact: true });
      continue;
    }

    const terms = tokenizeMeaningfulTerms(rawName);
    const hasTermHit = terms.some((term) => term.length >= 4 && haystack.includes(term));
    if (hasTermHit) {
      matched.push({ name: rawName, isVerified: Boolean(skill.isVerified), exact: false });
    }
  }

  return matched;
}

/**
 * Hard deterministic eligibility filter for permanent jobs.
 * Ensures an electrical worker cannot see unrelated jobs (e.g., masonry/tailoring/driving)
 * unless the job explicitly requires their category or specific non-generic skills.
 */
export function isEligiblePermanentJob(profile, workerDomains, job) {
  if (!profile) return { eligible: false, matchType: 'none', matchedSkills: [] };

  const jobDomains = detectJobCategoryDomains(job);
  const titleNorm = normalizeText(job.title);
  const matchedSkills = findMatchedSkills(profile, job);

  // 1. Primary occupation category match (strongest deterministic gate)
  for (const domainId of workerDomains.primaryDomains) {
    if (jobDomains.has(domainId)) {
      return { eligible: true, matchType: 'occupation_category', matchedDomain: domainId, matchedSkills };
    }
  }

  // 2. Secondary skill-derived category match
  for (const domainId of workerDomains.secondaryDomains) {
    if (jobDomains.has(domainId)) {
      return { eligible: true, matchType: 'skill_category', matchedDomain: domainId, matchedSkills };
    }
  }

  // 3. Job title explicitly matches worker's occupation domain regex
  for (const domainId of workerDomains.primaryDomains) {
    if (DOMAINS[domainId]?.pattern.test(titleNorm)) {
      return { eligible: true, matchType: 'occupation_title', matchedDomain: domainId, matchedSkills };
    }
  }

  // 4. Explicit non-generic skill overlap in job title/description/requirements
  const strongSkillHits = matchedSkills.filter((s) => s.exact || matchedSkills.length >= 2);
  if (strongSkillHits.length > 0) {
    return { eligible: true, matchType: 'skill_overlap', matchedDomain: null, matchedSkills };
  }

  // Fallback for workers whose profile has zero recognized domains and zero skills yet
  if (workerDomains.allDomains.size === 0 && (profile.skills || []).length === 0) {
    return { eligible: false, matchType: 'unclassified_worker', matchedSkills: [] };
  }

  return { eligible: false, matchType: 'unrelated', matchedSkills: [] };
}

function parseRequiredYears(text) {
  if (!text) return null;
  const ascii = toAsciiDigits(text).toLowerCase();
  const bnMatch = ascii.match(/(\d{1,2})\s*\+?\s*বছর/);
  if (bnMatch) return Number(bnMatch[1]);
  const enMatch = ascii.match(/(\d{1,2})\s*\+?\s*years?/);
  if (enMatch) return Number(enMatch[1]);
  return null;
}

function clampScore(value) {
  return Math.max(0, Math.min(100, Math.round(value)));
}

function computeSalaryScore(workerExpected, workerType, jobMin, jobMax, jobType) {
  if (!workerExpected || (!jobMin && !jobMax)) return { score: 5, reason: null };
  if (workerType && jobType && normalizeText(workerType) !== normalizeText(jobType)) {
    return { score: 5, reason: null };
  }

  const min = jobMin ?? jobMax;
  const max = jobMax ?? jobMin;
  if (workerExpected >= min && workerExpected <= max) {
    return { score: 10, reason: 'বেতন আপনার প্রত্যাশিত সীমার মধ্যে আছে' };
  }
  if (min > workerExpected) {
    return { score: 10, reason: 'বেতন আপনার প্রত্যাশিত হারের চেয়ে বেশি' };
  }
  if (max >= workerExpected * 0.85) {
    return { score: 6, reason: 'বেতন আপনার প্রত্যাশার কাছাকাছি' };
  }
  return { score: 2, reason: null };
}

/**
 * Compute deterministic weighted score (0–100) and Bengali explanation reasons
 * for an already hard-filtered permanent job.
 */
export function scorePermanentJob(profile, job, eligibility, applicationMap) {
  let score = 0;
  const reasons = [];

  // 1. Occupation / Domain relevance (up to 35 pts)
  const titleNorm = normalizeText(job.title);
  if (eligibility.matchType === 'occupation_category') {
    score += 30;
    const domainLabel = DOMAINS[eligibility.matchedDomain]?.label || job.category;
    reasons.push(`আপনার পেশা (${domainLabel}) এর সাথে সরাসরি মিলেছে`);
    if (DOMAINS[eligibility.matchedDomain]?.pattern.test(titleNorm)) {
      score += 5;
    }
  } else if (eligibility.matchType === 'occupation_title') {
    score += 28;
    const domainLabel = DOMAINS[eligibility.matchedDomain]?.label || job.category;
    reasons.push(`কাজের শিরোনাম আপনার পেশা (${domainLabel}) এর সাথে সামঞ্জস্যপূর্ণ`);
  } else if (eligibility.matchType === 'skill_category') {
    score += 22;
    const domainLabel = DOMAINS[eligibility.matchedDomain]?.label || job.category;
    reasons.push(`আপনার দক্ষতা ${domainLabel} ক্যাটাগরির সাথে মিলেছে`);
  } else {
    score += 18;
    reasons.push('আপনার প্রোফাইলের দক্ষতা এই কাজের বিবরণে উল্লেখ আছে');
  }

  // 2. Skill overlap (up to 25 pts)
  const matchedSkills = eligibility.matchedSkills || [];
  if (matchedSkills.length > 0) {
    const skillPts = matchedSkills.reduce((acc, s) => acc + (s.isVerified ? 9 : 7) + (s.exact ? 3 : 0), 0);
    score += Math.min(25, skillPts);
    const topNames = matchedSkills.slice(0, 2).map((s) => s.name).join(', ');
    reasons.push(`আপনার দক্ষতা (${topNames}) এই কাজের জন্য প্রয়োজনীয়`);
  } else if (eligibility.matchType === 'occupation_category') {
    // Same domain but no specific phrase matched in free text — modest baseline
    score += 8;
  }

  // 3. Location proximity (up to 15 pts)
  const wDistrict = normalizeLocationKey(profile.district);
  const wDivision = normalizeLocationKey(profile.division);
  const wUpazila = normalizeText(profile.upazila);
  const jDistrict = normalizeLocationKey(job.district);
  const jDivision = normalizeLocationKey(job.division);
  const jUpazila = normalizeText(job.upazila);

  if (wUpazila && jUpazila && wUpazila === jUpazila) {
    score += 15;
    reasons.push('কাজটি আপনার এলাকার (উপজেলা) মধ্যেই অবস্থিত');
  } else if (wDistrict && jDistrict && wDistrict === jDistrict) {
    score += 12;
    reasons.push('কাজটি আপনার পছন্দের জেলায় অবস্থিত');
  } else if (wDivision && jDivision && wDivision === jDivision) {
    score += 7;
    reasons.push('কাজটি আপনার বিভাগের মধ্যেই অবস্থিত');
  }

  // 4. Salary alignment (up to 10 pts)
  const salaryCheck = computeSalaryScore(
    profile.salaryExpected,
    profile.salaryType,
    job.salaryMin,
    job.salaryMax,
    job.salaryType,
  );
  score += salaryCheck.score;
  if (salaryCheck.reason) reasons.push(salaryCheck.reason);

  // 5. Experience alignment (up to 8 pts)
  const requiredYears = parseRequiredYears(`${job.requirements || ''} ${job.description || ''}`);
  const workerYears = Number(profile.experienceYears || 0);
  if (requiredYears === null) {
    score += 5;
  } else if (workerYears >= requiredYears) {
    score += 8;
    reasons.push(`আপনার ${toBn(workerYears)} বছরের অভিজ্ঞতা চাহিদার (${toBn(requiredYears)} বছর) সাথে মিলেছে`);
  } else if (workerYears >= requiredYears - 2) {
    score += 5;
  } else {
    score += 2;
  }

  // 6. Employer verification, availability, and application history (up to 7 pts)
  if (job.employer?.verificationStatus === 'verified') {
    score += 3;
  }
  if (profile.availability === 'immediately') {
    score += 2;
  }
  const existingApp = applicationMap.get(job.id);
  if (!existingApp) {
    score += 2;
  }

  return {
    id: job.id,
    jobId: job.id,
    jobType: 'permanent',
    title: job.title,
    category: job.category,
    division: job.division,
    district: job.district,
    upazila: job.upazila,
    salaryMin: job.salaryMin,
    salaryMax: job.salaryMax,
    salaryType: job.salaryType,
    employmentType: job.employmentType,
    vacancies: job.vacancies,
    deadline: job.deadline,
    createdAt: job.createdAt,
    employer: job.employer,
    hasApplied: Boolean(existingApp),
    applicationStatus: existingApp?.status || null,
    matchScore: clampScore(score),
    baseScore: clampScore(score),
    matchedSkills: matchedSkills.map((s) => s.name),
    reasons: reasons.slice(0, 4),
    _aiSummary: typeof job.description === 'string' ? job.description.slice(0, 300) : '',
  };
}

/**
 * Compute deterministic weighted score (0–100) and Bengali explanation reasons
 * for an already hard-filtered temporary job.
 * Never includes private fields (address, latitude, longitude, phone, description, closeHash).
 */
export function scoreTemporaryJob(profile, job) {
  let score = 0;
  const reasons = [];

  // 1. Exact trade match (already guaranteed by hard filter)
  const tradeLabel = TRADES[job.trade]?.[0] || job.trade;
  score += 45;
  reasons.push(`আপনার দক্ষতা “${tradeLabel}” কাজের সাথে সরাসরি মিলেছে`);

  // 2. Location proximity
  const wDistrict = normalizeLocationKey(profile.district);
  const jDistrict = normalizeLocationKey(job.district);
  if (wDistrict && jDistrict && wDistrict === jDistrict) {
    score += 20;
    reasons.push(`কাজটি আপনার জেলায় (${job.district}) অবস্থিত`);
  }

  // 3. Urgency
  if (job.urgent) {
    score += 15;
    reasons.push('জরুরি কাজ · এখনই কর্মী প্রয়োজন');
  } else {
    score += 5;
  }

  // 4. Pay alignment
  const payCheck = computeSalaryScore(
    profile.salaryExpected,
    profile.salaryType,
    job.pay,
    job.pay,
    job.payUnit,
  );
  score += payCheck.score;
  if (payCheck.reason) reasons.push(payCheck.reason.replace('বেতন', 'মজুরি'));

  // 5. Freshness (posted within 24h)
  const ageHours = (Date.now() - new Date(job.createdAt).getTime()) / 3600000;
  if (ageHours <= 6) {
    score += 10;
  } else if (ageHours <= 24) {
    score += 6;
  } else {
    score += 3;
  }

  return {
    id: job.id,
    jobId: job.id,
    jobType: 'temporary',
    trade: job.trade,
    tradeLabel,
    district: job.district,
    urgent: job.urgent,
    startDate: job.startDate,
    duration: job.duration,
    durationUnit: job.durationUnit,
    pay: job.pay,
    payUnit: job.payUnit,
    expiresAt: job.expiresAt,
    createdAt: job.createdAt,
    matchScore: clampScore(score),
    baseScore: clampScore(score),
    reasons: reasons.slice(0, 4),
  };
}

/**
 * Validate AI ranking output strictly so the AI cannot inject unauthorized jobs,
 * produce out-of-range scores, or return malformed explanations.
 */
export function validateAiRankings(rawText, candidateKeys) {
  let parsed;
  try {
    const cleaned = String(rawText || '')
      .replace(/^```(?:json)?\s*/i, '')
      .replace(/\s*```$/i, '')
      .trim();
    parsed = JSON.parse(cleaned);
  } catch {
    return null;
  }

  const list = Array.isArray(parsed) ? parsed : parsed?.rankings;
  if (!Array.isArray(list)) return null;

  const validated = new Map();
  for (const item of list) {
    if (!item || typeof item !== 'object') continue;
    const jobId = typeof item.jobId === 'string' ? item.jobId : null;
    const jobType = item.jobType === 'permanent' || item.jobType === 'temporary' ? item.jobType : null;
    const score = Number(item.matchScore);
    if (!jobId || !jobType || !Number.isFinite(score) || score < 0 || score > 100) continue;

    const key = `${jobType}:${jobId}`;
    if (!candidateKeys.has(key)) continue;

    const reasons = Array.isArray(item.reasons)
      ? item.reasons
          .filter((r) => typeof r === 'string' && r.trim().length > 0 && r.length <= 200)
          .map((r) => r.trim())
          .slice(0, 4)
      : [];

    validated.set(key, {
      matchScore: clampScore(score),
      reasons,
    });
  }

  return validated.size > 0 ? validated : null;
}

/**
 * Optional AI ranking layer (Phase 2 hook).
 * Strict privacy guarantees:
 * - Never sends NID, phone, email, name, exact address, village, password, or registration location.
 * - Never sends private temporary-job details (description, address, phone, lat/lng).
 * - Only ranks already hard-filtered top candidates.
 * - Falls back cleanly to deterministic scores on any failure or when disabled.
 */
async function applyOptionalAiRanking(profile, permanentCandidates, temporaryCandidates) {
  const enabled = process.env.AI_RECOMMENDATION_ENABLED === 'true';
  const apiKey = process.env.GEMINI_API_KEY;
  if (!enabled || !apiKey) return { rankingMode: 'deterministic', aiApplied: false };

  const topPermanent = permanentCandidates.slice(0, 10);
  const topTemporary = temporaryCandidates.slice(0, 6);
  const allCandidates = [...topPermanent, ...topTemporary];
  if (allCandidates.length === 0) return { rankingMode: 'deterministic', aiApplied: false };

  // Explicitly construct a PII-free payload
  const sanitizedWorker = {
    occupation: profile.occupation || '',
    skills: (profile.skills || []).map((s) => s.name).filter(Boolean).slice(0, 20),
    experienceYears: Number(profile.experienceYears || 0),
    division: profile.division || '',
    district: profile.district || '',
    salaryExpected: profile.salaryExpected ?? null,
    salaryType: profile.salaryType || null,
    availability: profile.availability || null,
    rating: Number(profile.rating || 5),
    totalJobsCompleted: Number(profile.totalJobsCompleted || 0),
  };

  const sanitizedJobs = allCandidates.map((job) =>
    job.jobType === 'permanent'
      ? {
          jobId: job.jobId,
          jobType: 'permanent',
          title: job.title,
          category: job.category,
          district: job.district,
          salaryMin: job.salaryMin,
          salaryMax: job.salaryMax,
          salaryType: job.salaryType,
          employmentType: job.employmentType,
          summary: job._aiSummary || '',
        }
      : {
          jobId: job.jobId,
          jobType: 'temporary',
          trade: job.tradeLabel,
          district: job.district,
          urgent: job.urgent,
          duration: job.duration,
          durationUnit: job.durationUnit,
          pay: job.pay,
          payUnit: job.payUnit,
        },
  );

  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
  const prompt = [
    'You are ranking pre-filtered job recommendations for a Bangladeshi skilled worker.',
    'Do NOT invent job IDs or change eligibility. Score only the provided jobs from 0 to 100.',
    'Write concise reasons in Bengali (max 3 reasons per job).',
    'Return ONLY valid JSON with shape: {"rankings":[{"jobId":"...","jobType":"permanent|temporary","matchScore":90,"reasons":["..."]}]}',
    `Worker: ${JSON.stringify(sanitizedWorker)}`,
    `Jobs: ${JSON.stringify(sanitizedJobs)}`,
  ].join('\n');

  try {
    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(4000),
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { responseMimeType: 'application/json', temperature: 0.1 },
      }),
    });
    if (!response.ok) return { rankingMode: 'deterministic', aiApplied: false };

    const data = await response.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    const candidateKeys = new Set(allCandidates.map((j) => `${j.jobType}:${j.jobId}`));
    const validated = validateAiRankings(rawText, candidateKeys);
    if (!validated) return { rankingMode: 'deterministic', aiApplied: false };

    for (const job of allCandidates) {
      const ai = validated.get(`${job.jobType}:${job.jobId}`);
      if (!ai) continue;
      // Ground AI score with deterministic base score
      job.matchScore = clampScore(job.baseScore * 0.45 + ai.matchScore * 0.55);
      if (ai.reasons.length > 0) {
        job.reasons = ai.reasons;
      }
    }

    return { rankingMode: 'hybrid-ai', aiApplied: true };
  } catch {
    return { rankingMode: 'deterministic', aiApplied: false };
  }
}

function stripInternalFields(job) {
  const clean = { ...job };
  delete clean._aiSummary;
  delete clean.baseScore;
  return clean;
}

/**
 * Main entry point: generates personalized recommendations for an authenticated worker.
 * Flow: Load profile → Fetch active jobs → Hard filter → Deterministic score → Optional AI rank → Return.
 */
export async function getRecommendedJobsForWorker(workerUserId, { includeOther = false, limit = 10 } = {}) {
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 10));

  const profile = await prisma.workerProfile.findUnique({
    where: { userId: workerUserId },
    select: {
      occupation: true,
      division: true,
      district: true,
      upazila: true,
      experienceYears: true,
      salaryExpected: true,
      salaryType: true,
      availability: true,
      rating: true,
      totalJobsCompleted: true,
      skills: {
        select: { name: true, category: true, proficiency: true, isVerified: true },
      },
    },
  });

  if (!profile) {
    return {
      permanentJobs: [],
      temporaryJobs: [],
      otherRelevantJobs: [],
      meta: {
        rankingMode: 'deterministic',
        aiApplied: false,
        matchedDomains: [],
        includeOther: Boolean(includeOther),
        totalPermanentCandidates: 0,
        totalTemporaryCandidates: 0,
        hasWorkerProfile: false,
      },
    };
  }

  const [activePermanentJobs, activeTemporaryJobs, workerApplications] = await Promise.all([
    prisma.job.findMany({
      where: { status: 'active' },
      select: {
        id: true,
        title: true,
        category: true,
        description: true,
        requirements: true,
        vacancies: true,
        division: true,
        district: true,
        upazila: true,
        salaryMin: true,
        salaryMax: true,
        salaryType: true,
        employmentType: true,
        deadline: true,
        createdAt: true,
        employer: {
          select: {
            id: true,
            name: true,
            avatar: true,
            verificationStatus: true,
            employerProfile: {
              select: {
                companyName: true,
                district: true,
                division: true,
              },
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 150,
    }),
    // Privacy-safe projection: never query private temporary job fields here
    prisma.temporaryJob.findMany({
      where: { expiresAt: { gt: new Date() } },
      select: {
        id: true,
        trade: true,
        district: true,
        urgent: true,
        startDate: true,
        duration: true,
        durationUnit: true,
        pay: true,
        payUnit: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: [{ urgent: 'desc' }, { createdAt: 'desc' }],
      take: 100,
    }),
    prisma.application.findMany({
      where: { workerId: workerUserId },
      select: { jobId: true, status: true },
    }),
  ]);

  const applicationMap = new Map(workerApplications.map((app) => [app.jobId, app]));
  const workerDomains = detectWorkerDomains(profile);

  // Step 1: Hard deterministic eligibility filter
  const eligiblePermanent = [];
  const otherPermanent = [];

  for (const job of activePermanentJobs) {
    const eligibility = isEligiblePermanentJob(profile, workerDomains, job);
    if (eligibility.eligible) {
      eligiblePermanent.push(scorePermanentJob(profile, job, eligibility, applicationMap));
    } else if (includeOther) {
      const existingApp = applicationMap.get(job.id);
      otherPermanent.push({
        id: job.id,
        jobId: job.id,
        jobType: 'permanent',
        title: job.title,
        category: job.category,
        division: job.division,
        district: job.district,
        upazila: job.upazila,
        salaryMin: job.salaryMin,
        salaryMax: job.salaryMax,
        salaryType: job.salaryType,
        employmentType: job.employmentType,
        vacancies: job.vacancies,
        deadline: job.deadline,
        createdAt: job.createdAt,
        employer: job.employer,
        hasApplied: Boolean(existingApp),
        applicationStatus: existingApp?.status || null,
        matchScore: 0,
        matchedSkills: [],
        reasons: ['অন্য পেশার কাজ · অন্বেষণ মোডে দেখানো হচ্ছে'],
      });
    }
  }

  // Strictly reuse the same trade matcher used by temporary job access control
  const eligibleTemporary = activeTemporaryJobs
    .filter((job) => matchesTrade(profile, job.trade))
    .map((job) => scoreTemporaryJob(profile, job));

  // Step 2: Deterministic sorting prior to optional AI ranking
  eligiblePermanent.sort((a, b) => b.matchScore - a.matchScore || new Date(b.createdAt) - new Date(a.createdAt));
  eligibleTemporary.sort((a, b) => b.matchScore - a.matchScore || Number(b.urgent) - Number(a.urgent));

  // Step 3: Optional AI ranking (only over already-eligible candidates, with strict fallback)
  const aiMeta = await applyOptionalAiRanking(profile, eligiblePermanent, eligibleTemporary);

  if (aiMeta.aiApplied) {
    eligiblePermanent.sort((a, b) => b.matchScore - a.matchScore || new Date(b.createdAt) - new Date(a.createdAt));
    eligibleTemporary.sort((a, b) => b.matchScore - a.matchScore || Number(b.urgent) - Number(a.urgent));
  }

  return {
    permanentJobs: eligiblePermanent.slice(0, safeLimit).map(stripInternalFields),
    temporaryJobs: eligibleTemporary.slice(0, safeLimit).map(stripInternalFields),
    otherRelevantJobs: includeOther ? otherPermanent.slice(0, safeLimit) : [],
    meta: {
      rankingMode: aiMeta.rankingMode,
      aiApplied: aiMeta.aiApplied,
      matchedDomains: Array.from(workerDomains.allDomains).map((id) => ({
        id,
        label: DOMAINS[id]?.label || id,
      })),
      includeOther: Boolean(includeOther),
      totalPermanentCandidates: eligiblePermanent.length,
      totalTemporaryCandidates: eligibleTemporary.length,
      hasWorkerProfile: true,
    },
  };
}

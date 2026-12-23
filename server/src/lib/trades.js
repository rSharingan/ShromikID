// Shared deterministic trade/category definitions and matching helpers.
// Used by both temporary job access control and personalized job recommendations
// so eligibility rules never drift between endpoints.

export const TRADES = {
  electrical: ['বিদ্যুৎ ও ওয়্যারিং', /ইলেকট্র|বিদ্যুৎ|ওয়্যার|ওয়্যার|ওয়ারিং|ডিবি বোর্ড|electric|wiring/i],
  masonry: ['দেয়াল মেরামত ও রাজমিস্ত্রি', /রাজমিস্ত্রি|নির্মাণ|প্লাস্টার|mason|plaster|construction/i],
  cooling: ['ফ্রিজ ও এসি মেরামত', /ফ্রিজ|এসি|রেফ্রিজ|fridge|refriger|air condition|hvac|\ba\/?c\b/i],
  plumbing: ['পানি ও পাইপ মেরামত', /প্লাম্ব|পাইপ|স্যানিটারি|plumb|pipe/i],
  paint: ['রং করা', /রং|পেইন্ট|paint/i],
  wood: ['কাঠ ও আসবাব', /কাঠ|ফার্নিচার|carpent|woodwork|furniture/i],
  tile: ['টাইলস ও মার্বেল', /টাইল|মার্বেল|tiling|tiles?|marble/i],
  welding: ['ওয়েল্ডিং ও গ্রিল', /ওয়েল্ড|ওয়েল্ড|গ্রিল|weld|grill/i],
};

/**
 * Checks whether a worker profile matches a temporary job trade.
 * Strictly deterministic — must remain the sole authority for temporary job access.
 */
export function matchesTrade(profile, trade) {
  if (!profile || !Object.hasOwn(TRADES, trade)) return false;
  const pattern = TRADES[trade][1];
  const values = [profile.occupation, ...(profile.skills || []).map((skill) => skill.name)];
  return values.some((value) => typeof value === 'string' && pattern.test(value.normalize('NFC')));
}

// Extended domains for permanent job matching (includes trades above + permanent-job categories).
export const DOMAINS = {
  electrical: {
    label: 'ইলেকট্রিক্যাল ও ইলেকট্রনিক্স',
    categories: ['Electrical & Electronics', 'Electrical'],
    pattern: /ইলেকট্র|বিদ্যুৎ|ওয়্যার|ওয়্যার|ওয়ারিং|ডিবি বোর্ড|প্যানেল বোর্ড|প্যানেল-বোর্ড|সাবস্টেশন|জেনারেটর|সোলার|থ্রি-ফেজ|৩-ফেজ|বাসবার|সার্কিট ব্রেকার|মোটর রিওয়াইন্ডিং|electric|wiring|panel|substation|generator|solar|three-phase|3-phase|circuit breaker|transformer/i,
  },
  masonry: {
    label: 'নির্মাণ ও রাজমিস্ত্রি',
    categories: ['Construction & Masonry', 'Construction'],
    pattern: /রাজমিস্ত্রি|নির্মাণ|প্লাস্টার|ব্রিকওয়ার্ক|ব্রিকওয়ার্ক|কংক্রিট|সিভিল|mason|plaster|construction|brickwork|concrete|civil/i,
  },
  cooling: {
    label: 'ফ্রিজ ও এসি মেরামত',
    categories: ['HVAC & Cooling'],
    pattern: /ফ্রিজ|এসি|রেফ্রিজ|এইচভিএসি|fridge|refriger|air condition|hvac|\ba\/?c\b/i,
  },
  plumbing: {
    label: 'প্লাম্বিং ও স্যানিটারি',
    categories: ['Plumbing & Sanitation', 'Plumbing'],
    pattern: /প্লাম্ব|পাইপ|স্যানিটারি|সাবমার্সিবল|ড্রেনেজ|plumb|pipe|sanitary|drainage|submersible/i,
  },
  paint: {
    label: 'রং করা ও পেইন্টিং',
    categories: ['Painting & Finishing', 'Painting'],
    pattern: /পেইন্ট|রঙের কাজ|রং মিস্ত্রি|রঙ মিস্ত্রি|রং করা|ওয়াল পেইন্ট|paint|painter/i,
  },
  wood: {
    label: 'কাঠমিস্ত্রি ও ফার্নিচার',
    categories: ['Carpentry & Woodwork', 'Carpentry'],
    pattern: /কাঠ|ফার্নিচার|আসবাব|carpent|woodwork|furniture/i,
  },
  tile: {
    label: 'টাইলস ও মার্বেল',
    categories: ['Tiling & Marble'],
    pattern: /টাইল|মার্বেল|tiling|tiles?|marble/i,
  },
  welding: {
    label: 'ওয়েল্ডিং ও গ্রিল',
    categories: ['Welding & Fabrication', 'Welding'],
    pattern: /ওয়েল্ড|ওয়েল্ড|গ্রিল|ফ্যাব্রিকেশন|weld|grill|fabricat/i,
  },
  tailoring: {
    label: 'দর্জি ও গার্মেন্টস',
    categories: ['Tailoring & Garments', 'Garments'],
    pattern: /দর্জি|টেইলার|গার্মেন্ট|পোশাক|প্যাটার্ন|সেলাই|ওভারলক|ফ্ল্যাটলক|স্যাম্পল মেকার|নিটওয়্যার|tailor|garment|sewing|pattern|sample maker|overlock|flatlock|apparel|knitwear/i,
  },
  driving: {
    label: 'পরিবহন ও ড্রাইভিং',
    categories: ['Transport & Driving', 'Driving'],
    pattern: /ড্রাইভ|চালক|ট্রাক|ক্রেন|পরিবহন|হেভি ভেহিকেল|ভ্যান|বাস|গাড়ি|গাড়ি|driv|truck|crane|transport|vehicle|forklift/i,
  },
  hospitality: {
    label: 'হোটেল ও হসপিটালিটি',
    categories: ['Hospitality'],
    pattern: /হোটেল|রেস্টুরেন্ট|শেফ|বাবুর্চি|ওয়েটার|ওয়েটার|হসপিটালিটি|hotel|restaurant|chef|cook|waiter|hospitality/i,
  },
  domestic: {
    label: 'গৃহস্থালি ও ক্লিনিং',
    categories: ['Domestic Work'],
    pattern: /গৃহস্থালি|ক্লিন|পরিচ্ছন্ন|হাউসকিপ|domestic|clean|housekeep/i,
  },
  digital: {
    label: 'ডিজিটাল স্কিলস',
    categories: ['Digital Skills'],
    pattern: /ডিজিটাল|কম্পিউটার|ডাটা এন্ট্রি|গ্রাফিক|সফটওয়্যার|সফটওয়্যার|digital|computer|data entry|graphic|software|web/i,
  },
  agriculture: {
    label: 'কৃষি ও পশুপালন',
    categories: ['Agriculture'],
    pattern: /কৃষি|খামার|পশুপালন|মৎস্য|agri|farm|livestock|poultry|fishery/i,
  },
};

export const DISTRICT_ALIASES = {
  dhaka: ['dhaka', 'ঢাকা'],
  chittagong: ['chittagong', 'chattogram', 'চট্টগ্রাম'],
  sylhet: ['sylhet', 'সিলেট'],
  khulna: ['khulna', 'খুলনা'],
  rajshahi: ['rajshahi', 'রাজশাহী'],
  barisal: ['barisal', 'barishal', 'বরিশাল'],
  rangpur: ['rangpur', 'রংপুর'],
  mymensingh: ['mymensingh', 'ময়মনসিংহ', 'ময়মনসিংহ'],
  gazipur: ['gazipur', 'গাজীপুর'],
  narayanganj: ['narayanganj', 'নারায়ণগঞ্জ', 'নারায়ণগঞ্জ'],
  comilla: ['comilla', 'cumilla', 'কুমিল্লা'],
};

const BENGALI_TO_ASCII_DIGITS = {
  '০': '0', '১': '1', '২': '2', '৩': '3', '৪': '4',
  '৫': '5', '৬': '6', '৭': '7', '৮': '8', '৯': '9',
};

export function normalizeText(value) {
  if (typeof value !== 'string') return '';
  return value.normalize('NFC').trim().toLowerCase();
}

export function normalizeLocationKey(value) {
  const norm = normalizeText(value);
  if (!norm) return '';
  for (const [canonical, aliases] of Object.entries(DISTRICT_ALIASES)) {
    if (aliases.some((alias) => normalizeText(alias) === norm || norm.includes(normalizeText(alias)))) {
      return canonical;
    }
  }
  return norm;
}

export function toAsciiDigits(value) {
  if (value === null || value === undefined) return '';
  return String(value).replace(/[০-৯]/g, (digit) => BENGALI_TO_ASCII_DIGITS[digit] || digit);
}

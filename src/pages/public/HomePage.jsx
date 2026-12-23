import { passportExamples } from '../../data/passportExamples';
import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { jobsService } from '../../services/api';
import CompanyLogo from '../../components/common/CompanyLogo';
import { jobs } from '../../data/jobs';
import { Link, useNavigate } from 'react-router-dom';
import PublicLayout from '../../components/layouts/PublicLayout';
import { Button, InteractiveCardScroll } from '../../components/common';
import { useAuth } from '../../contexts/AuthContext';
import { experiencesService } from '../../services/api';
import {
  Search,
  MapPin,
  ShieldCheck,
  Award,
  Users,
  Briefcase,
  CheckCircle2,
  Zap,
  Star,
  ArrowRight,
  BadgeCheck,
  Check,
  Building2,
  CreditCard,
  Handshake,
  MessageSquareQuote,
  Send,
} from 'lucide-react';

function FlagBanner({ children }) {
  const video = useRef(null);
  const [paused, setPaused] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [companies, setCompanies] = useState([]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setPaused(preference.matches);
    preference.addEventListener('change', update);
    jobsService.getJobs({ limit: 60 }).then(({ data }) => {
      const employers = new Map();
      for (const job of data) {
        const name = job.employer?.employerProfile?.companyName || job.company;
        if (name) employers.set(job.employer?.id || name, { name, logo: job.employer?.avatar });
      }
      setCompanies([...employers]);
    }).catch(() => setCompanies([]));
    return () => preference.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    if (paused) video.current.pause();
    else video.current.play().catch(() => {});
  }, [paused]);

  const entries = companies.length ? companies : [...new Set(jobs.map(job => job.company))].map(name => [name, { name }]);
  const repeats = Math.ceil(12 / entries.length);
  return (
    <div className={paused ? 'flag-banner paused' : 'flag-banner'}>
      <div className="relative isolate overflow-hidden bg-emerald-950">
        <video ref={video} muted loop playsInline preload="none" aria-hidden="true"
          poster="/bangladesh-flag.jpg" src="/bangladesh-flag.mp4"
          className="absolute inset-0 -z-20 h-full w-full object-cover" />
        <div className="absolute inset-0 -z-10 bg-[#021f20]/60" />
        {children}
        <button type="button" onClick={() => setPaused(!paused)}
          aria-label={paused ? 'অ্যানিমেশন চালু করুন' : 'অ্যানিমেশন থামান'}
          className="absolute bottom-2 left-3 rounded-full border border-white/40 bg-black/40 p-2 text-white hover:bg-black/70">
          {paused ? <Play size={16} /> : <Pause size={16} />}
        </button>
      </div>
      <div className="overflow-hidden bg-white py-6 text-center">
        <p className="mb-4 text-sm text-slate-600">{companies.length ? 'নিয়োগ দিচ্ছে যেসব প্রতিষ্ঠান' : 'প্রতিষ্ঠানের নমুনা'}</p>
        <div className="company-strip">
          <div className="company-track" style={{ animationDuration: `${repeats * entries.length * 5}s` }}>
            {Array.from({ length: repeats * 2 }, (_, index) => (
              <div className="company-set" key={index} aria-hidden={index > 0}>
                {entries.map(([id, { name, logo }]) => (
                  <span key={id} className="flex items-center gap-3">
                    <CompanyLogo src={logo} className="h-10 w-14" />
                    {name}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

const HomePage = () => {
  const navigate = useNavigate();
  const { user, isLoggedIn } = useAuth();
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('সকল');
  const [selectedLocation, setSelectedLocation] = useState('');
  const [experiences, setExperiences] = useState([]);
  const [experienceForm, setExperienceForm] = useState({ headline: '', occupation: '', organization: '', location: '', rating: 5, story: '' });
  const [experienceLoading, setExperienceLoading] = useState(false);
  const [experienceMessage, setExperienceMessage] = useState('');

  useEffect(() => {
    experiencesService.getApproved()
      .then((response) => setExperiences(response.data || []))
      .catch(() => setExperiences([]));
  }, []);

  const categories = [
    { id: 'সকল', name: 'সকল পেশা', count: '১২,৮০০+' },
    { id: 'electrical', name: 'ইলেকট্রিশিয়ান', count: '২,৪৫০+', icon: Zap },
    { id: 'construction', name: 'রাজমিস্ত্রি ও নির্মাণ', count: '৩,২০০+', icon: Building2 },
    { id: 'tailoring', name: 'দর্জি ও গার্মেন্টস', count: '১,৮৫০+', icon: Award },
    { id: 'driving', name: 'ড্রাইভার ও পরিবহন', count: '২,১০০+', icon: Briefcase },
    { id: 'plumbing', name: 'প্লাম্বার ও স্যানিটারি', count: '১,৪০০+', icon: CheckCircle2 },
    { id: 'carpentry', name: 'কাঠমিস্ত্রি', count: '৯৮০+', icon: Users },
  ];

  // Bento grid showcase workers (matching the Pinterest demo aesthetic)
  const showcaseWorkers = [
    {
      id: 'SHR-W-2026-000201',
      name: 'মোঃ রহিম উদ্দিন',
      occupation: 'সিনিয়র ইন্ডাস্ট্রিয়াল ইলেকট্রিশিয়ান',
      location: 'মিরপুর, ঢাকা',
      rating: 4.9,
      reviews: 28,
      experience: '৭ বছর অভিজ্ঞতা',
      status: 'ভেরিফাইড স্কিল',
      dailyWage: '৳ ৯০০/দিন',
      badge: 'জনপ্রিয় দক্ষতা',
      skills: ['৩-ফেজ ওয়্যারিং', 'ডিবি বোর্ড সেটআপ', 'সোলার ইনভার্টার'],
      initials: 'র',
    },
    {
      id: 'SHR-W-2026-000202',
      name: 'মোসাঃ করিমা বেগম',
      occupation: 'মাস্টার টেইলার ও স্যাম্পল মেকার',
      location: 'আগ্রাবাদ, চট্টগ্রাম',
      rating: 4.8,
      reviews: 19,
      experience: '৫ বছর অভিজ্ঞতা',
      status: 'ভেরিফাইড স্কিল',
      dailyWage: '৳ ৮০০/দিন',
      badge: 'শীর্ষ রেটিং',
      skills: ['প্যাটার্ন কাটিং', 'ওভারলক মেশিন', 'কোয়ালিটি ফিনিশিং'],
      initials: 'ক',
    },
    {
      id: 'SHR-W-2026-000203',
      name: 'আবুল হোসেন',
      occupation: 'মাস্টার প্লাম্বার ও পাইপফিটার',
      location: 'জিন্দাবাজার, সিলেট',
      rating: 4.7,
      reviews: 14,
      experience: '৬ বছর অভিজ্ঞতা',
      status: 'উপলব্ধ',
      dailyWage: '৳ ৭৫০/দিন',
      badge: 'দ্রুত বুকিং',
      skills: ['সিপিভিসি পাইপফিটিং', 'পাম্প মোটর', 'স্যানিটারি লাইন'],
      initials: 'আ',
    },
    {
      id: 'SHR-W-2026-000204',
      name: 'মোঃ সাইফুল ইসলাম',
      occupation: 'হেভি ভেহিক্যাল ও ক্রেন ড্রাইভার',
      location: 'খুলনা সদর',
      rating: 4.9,
      reviews: 32,
      experience: '৮ বছর অভিজ্ঞতা',
      status: 'বিআরটিএ লাইসেন্সপ্রাপ্ত',
      dailyWage: '৳ ১,১০০/দিন',
      badge: 'বিশ্বস্ত ড্রাইভার',
      skills: ['হেভি লাইসেন্স', 'কনটেইনার মুভিং', 'নিরাপদ ড্রাইভিং'],
      initials: 'স',
    },
  ];

  const featured = passportExamples.find(worker => worker.category === selectedCategory) ?? passportExamples[0];

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    navigate(`/jobs?search=${encodeURIComponent(searchQuery)}&location=${encodeURIComponent(selectedLocation)}`);
  };

  const handleExperienceSubmit = async (event) => {
    event.preventDefault();
    setExperienceLoading(true);
    setExperienceMessage('');
    try {
      await experiencesService.submit({
        ...experienceForm,
        occupation: experienceForm.occupation || user?.workerProfile?.occupation || user?.employerProfile?.industry || '',
        organization: experienceForm.organization || user?.employerProfile?.companyName || '',
      });
      setExperienceForm({ headline: '', occupation: user?.workerProfile?.occupation || user?.employerProfile?.industry || '', organization: user?.employerProfile?.companyName || '', location: '', rating: 5, story: '' });
      setExperienceMessage('আপনার অভিজ্ঞতা জমা হয়েছে। প্রকাশের আগে আমাদের দল এটি পর্যালোচনা করবে।');
    } catch (error) {
      setExperienceMessage(error.message || 'অভিজ্ঞতা জমা করা যায়নি। আবার চেষ্টা করুন।');
    } finally {
      setExperienceLoading(false);
    }
  };

  return (
    <PublicLayout>
      <div className="passport-home bg-[#faf9f5] text-slate-900">
        <FlagBanner>
          <div className="container grid items-center gap-10 pt-12 pb-14 lg:grid-cols-2 lg:gap-16 lg:py-20">
            <div>
              <p className="mb-4 text-sm font-medium text-emerald-100">বাংলাদেশের প্রথম জাতীয় ডিজিটাল স্কিল পাসপোর্ট প্ল্যাটফর্ম</p>
              <h1 className="text-3xl font-semibold sm:text-5xl lg:text-[48px] !leading-[1.3]">দক্ষতা দেখান<br />জেলাভিত্তিক কাজ খুঁজুন</h1>
              <p className="mb-6 mt-4 max-w-lg text-lg text-slate-600">বাংলাদেশের ৫ কোটিরও বেশি অপ্রাতিষ্ঠানিক শ্রমজীবীর জন্য কাজের সুযোগ, সরকারি স্বীকৃতি ও বিশ্বস্ত নিয়োগ ব্যবস্থা</p>
              <form
                onSubmit={handleSearchSubmit}
                className="grid gap-2 sm:grid-cols-[1fr_10rem] lg:grid-cols-[1fr_11rem]"
              >
                <div className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-3 focus-within:ring-2 focus-within:ring-emerald-700">
                  <Search size={20} className="text-emerald-600 flex-shrink-0" />
                  <input
                    type="text"
                    aria-label="পেশা বা কাজ" placeholder="পেশা বা কাজ"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full bg-transparent text-sm sm:text-base text-slate-900 placeholder-slate-400 focus:outline-none"
                  />
                </div>

                <div className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-3 focus-within:ring-2 focus-within:ring-emerald-700">
                  <MapPin size={18} className="text-slate-400 flex-shrink-0" />
                  <select aria-label="জেলা"
                    value={selectedLocation}
                    onChange={(e) => setSelectedLocation(e.target.value)}
                    className="w-full bg-transparent text-sm text-slate-700 focus:outline-none cursor-pointer"
                  >
                    <option value="">সকল জেলা</option>
                    <option value="Dhaka">ঢাকা জেলা</option>
                    <option value="Chittagong">চট্টগ্রাম জেলা</option>
                    <option value="Sylhet">সিলেট জেলা</option>
                    <option value="Khulna">খুলনা জেলা</option>
                    <option value="Rajshahi">রাজশাহী জেলা</option>
                  </select>
                </div>

                <button
                  type="submit"
                  className="flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-6 py-3 text-white font-semibold hover:bg-emerald-900 sm:col-span-2"
                >
                  <span>কাজ খুঁজুন</span>
                  <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                </button>
              </form>
            </div>
            <div className="mx-auto w-full max-w-lg">
              <article aria-label="স্কিল পাসপোর্টের নমুনা" className="passport-card overflow-hidden rounded-2xl bg-[#104739] text-white">
                <div className="passport-slot" />
                <div className="flex items-center justify-between gap-2 border-b border-white/20 px-5 py-4 sm:px-8">
                  <span className="text-xl font-semibold">শ্রমিক আইডি</span>
                  <span className="text-sm text-emerald-100">ডিজিটাল স্কিল পাসপোর্ট</span>
                </div>
                <div className="flex items-center gap-4 p-5 sm:gap-6 sm:p-8">
                  <div className="grid h-24 w-20 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#e2ecda] text-4xl text-emerald-950">
                    {featured.photo ? (
                      <img src={featured.photo} alt={featured.name} width="80" height="96" className="h-full w-full object-cover" />
                    ) : featured.initials}
                  </div>
                  <div>
                    <h2 className="text-2xl font-medium sm:text-3xl">{featured.name}</h2>
                    <p className="mt-1">{featured.occupation}</p>
                    <p className="mt-2 text-sm text-emerald-100">{featured.location} · {featured.experience}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 bg-[#0b372e] pl-5 pr-16 py-4 sm:px-8">
                  <span className="font-mono text-sm">{featured.id}</span>
                  <span className="flex items-center gap-2 text-sm text-emerald-100"><BadgeCheck size={18} />{featured.certificateIssuer}</span>
                </div>
              </article>
              <p className="mt-3 text-center text-sm text-white">স্কিল পাসপোর্টের নমুনা</p>
            </div>
          </div>
        </FlagBanner>
        <section className="container pb-12">
          <div className="my-6 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-emerald-200 bg-white p-5">
            <div>
              <h2 className="text-xl font-semibold">বাসায় মেরামতের জন্য কর্মী দরকার?</h2>
              <p className="text-slate-600">জরুরি কাজ বা কয়েক দিনের প্রকল্পের জন্য সময় ও মজুরি ঠিক করে বিজ্ঞপ্তি দিন</p>
            </div>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/temporary-work" className="font-medium text-emerald-800">অস্থায়ী কাজ দেখুন</Link>
              <Link to="/temporary-work?post=1" className="rounded-lg bg-emerald-800 px-4 py-3 text-white hover:bg-emerald-900 hover:text-white">কর্মী চাই</Link>
            </div>
          </div>
          <div>
            {/* Interactive Category Pills */}
            <div className="flex items-center gap-2 flex-wrap border-t border-slate-200 py-6">
              {categories.map((cat) => (
                <button
                  key={cat.id}
                  aria-pressed={selectedCategory === cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`px-3 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors duration-200 flex items-center gap-2 border ${
                    selectedCategory === cat.id
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50'
                  }`}
                >
                  {cat.icon && <cat.icon size={15} aria-hidden="true" />}
                  <span>{cat.name}</span>
                  <span className="text-xs opacity-70">({cat.count})</span>
                </button>
              ))}
            </div>

            <div className="py-6 relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
                <div>
                  <div className="flex items-center gap-2 text-emerald-600 font-semibold text-xs mb-1">
                    <ShieldCheck size={16} />
                    <span>জাতীয় ডাটাবেজ দ্বারা যাচাইকৃত</span>
                  </div>
                  <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900">
                    সেরা রেটেড ও উপলব্ধ দক্ষ শ্রমিক
                  </h2>
                </div>
                <Link to="/jobs">
                  <Button variant="outline" className="rounded-full text-xs sm:text-sm font-semibold gap-2 border-slate-300">
                    <span>সকল সার্কুলার দেখুন</span>
                    <ArrowRight size={14} />
                  </Button>
                </Link>
              </div>

              {/* 4-Card Bento Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {showcaseWorkers.map((worker) => (
                  <div
                    key={worker.id}
                    className="bg-white rounded-2xl p-5 border border-slate-200/80 hover:border-emerald-400 shadow-sm transition-colors duration-150 flex flex-col justify-between group"
                  >
                    <div>
                      {/* Top Badge & Status */}
                      <div className="flex items-center justify-between mb-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
                          {worker.badge}
                        </span>
                        <div className="flex items-center gap-1 text-xs font-semibold text-slate-700">
                          <Star size={14} className="text-amber-400 fill-amber-400" />
                          <span>{worker.rating}</span>
                          <span className="text-slate-400 font-normal">({worker.reviews})</span>
                        </div>
                      </div>

                      {/* Avatar & Info */}
                      <div className="flex items-center gap-3 mb-4">
                        <div
                          className={`w-12 h-12 rounded-2xl bg-emerald-800 flex items-center justify-center text-white font-semibold text-lg transition-transform`}
                        >
                          {worker.initials}
                        </div>
                        <div>
                          <h3 className="font-semibold text-slate-900 text-base group-hover:text-emerald-600 transition-colors">
                            {worker.name}
                          </h3>
                          <p className="text-xs text-slate-500 flex items-center gap-1">
                            <MapPin size={12} className="text-slate-400" />
                            {worker.location}
                          </p>
                        </div>
                      </div>

                      {/* Occupation & Experience */}
                      <div className="bg-slate-50 p-2.5 rounded-xl mb-3 border border-slate-100">
                        <p className="text-xs font-semibold text-slate-800">{worker.occupation}</p>
                        <p className="text-xs text-slate-500">{worker.experience}</p>
                      </div>

                      {/* Skills Tags */}
                      <div className="flex flex-wrap gap-1.5 mb-4">
                        {worker.skills.map((skill, idx) => (
                          <span
                            key={idx}
                            className="px-2 py-0.5 rounded-md text-xs font-medium bg-slate-100 text-slate-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Bottom Action & Wage */}
                    <div className="pt-3 border-t border-slate-100 flex items-center justify-between mt-2">
                      <div>
                        <span className="text-xs text-slate-400 block">মজুরি রেট</span>
                        <span className="text-xs font-semibold text-emerald-700">{worker.dailyWage}</span>
                      </div>
                      <Link to="/register/employer">
                        <button className="px-3 py-1.5 bg-emerald-50 hover:bg-emerald-600 hover:text-white text-emerald-800 rounded-lg text-xs font-semibold transition-colors">
                          নিয়োগ দিন
                        </button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <InteractiveCardScroll />

        {/* 3. CORE BENEFITS & VALUE PILLARS (Modern Bento Design) */}
        <section className="py-16 lg:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-3xl mx-auto mb-14">
            <h2 className="text-xs font-semibold text-emerald-600 mb-2">
              কেন শ্রমিকআইডি প্রয়োজন?
            </h2>
            <h3 className="text-3xl sm:text-4xl font-semibold text-slate-900">
              অপ্রাতিষ্ঠানিক শ্রমজীবী ও নিয়োগকর্তাদের আধুনিক সেতু
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 transition-colors duration-150">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-700 flex items-center justify-center mb-6 font-semibold text-2xl">
                <CreditCard size={26} aria-hidden="true" />
              </div>
              <h4 className="text-xl font-semibold text-slate-900 mb-3">ডিজিটাল স্কিল পাসপোর্ট</h4>
              <p className="text-slate-600 text-sm leading-relaxed mb-6">
                স্থায়ী কিউআর কোড এবং অনন্য আইডি (যেমন: <code>SHR-W-2026-XXXXX</code>) যা আপনার বিগত কাজের ইতিহাস ও দক্ষতার প্রমাণ হিসেবে কাজ করে।
              </p>
              <ul className="space-y-2 text-xs font-semibold text-slate-700">
                <li className="flex items-center gap-2">
                  <Check size={15} className="text-emerald-600" />
                  <span>জাতীয় পরিচয়পত্র ও পুলিশ ভেরিফিকেশন</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={15} className="text-emerald-600" />
                  <span>সার্টিফিকেট ও কারিগরি প্রশিক্ষণ রেকর্ড</span>
                </li>
              </ul>
            </div>

            {/* Card 2 */}
            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 transition-colors duration-150">
              <div className="w-14 h-14 rounded-2xl bg-blue-100 text-blue-700 flex items-center justify-center mb-6 font-semibold text-2xl">
                <Handshake size={26} aria-hidden="true" />
              </div>
              <h4 className="text-xl font-semibold text-slate-900 mb-3">দালালমুক্ত সরাসরি নিয়োগ</h4>
              <p className="text-slate-600 text-sm leading-relaxed mb-6">
                কোনো মধ্যস্বত্বভোগী বা দালালের কমিশন ছাড়াই ঠিকাদার, প্রতিষ্ঠান ও গৃহমালিকদের সাথে সরাসরি যোগাযোগ এবং ন্যায্য পারিশ্রমিক নিশ্চিতকরণ।
              </p>
              <ul className="space-y-2 text-xs font-semibold text-slate-700">
                <li className="flex items-center gap-2">
                  <Check size={15} className="text-blue-600" />
                  <span>ন্যায্য দৈনিক ও মাসিক বাজার মজুরি</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={15} className="text-blue-600" />
                  <span>সরাসরি বিকাশ/নগদে মজুরি প্রদান</span>
                </li>
              </ul>
            </div>

            {/* Card 3 */}
            <div className="bg-white rounded-2xl p-8 border border-slate-200/80 transition-colors duration-150">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mb-6 font-semibold text-2xl">
                <ShieldCheck size={26} aria-hidden="true" />
              </div>
              <h4 className="text-xl font-semibold text-slate-900 mb-3">সামাজিক নিরাপত্তা ও কল্যাণ</h4>
              <p className="text-slate-600 text-sm leading-relaxed mb-6">
                কর্মক্ষেত্রে দুর্ঘটনা বীমা, জরুরি চিকিৎসা ভাতা এবং শ্রমিক কল্যাণ তহবিলের সুযোগ সুবিধা যা শ্রমিকের পরিবারকে নিরাপত্তা দেয়।
              </p>
              <ul className="space-y-2 text-xs font-semibold text-slate-700">
                <li className="flex items-center gap-2">
                  <Check size={15} className="text-amber-600" />
                  <span>জরুরি চিকিৎসা অনুদান সহায়তা</span>
                </li>
                <li className="flex items-center gap-2">
                  <Check size={15} className="text-amber-600" />
                  <span>বিনামূল্যে সরকারি স্কিল ট্রেনিং সুবিধা</span>
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section className="bg-[#f2f7f4] py-16 lg:py-20 border-y border-emerald-100">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid lg:grid-cols-[1fr_0.8fr] gap-10 items-start">
              <div>
                <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold mb-3">
                  <MessageSquareQuote size={17} />
                  <span>কমিউনিটির অভিজ্ঞতা</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-semibold text-slate-900">কাজের গল্প, মানুষের মুখে</h2>
                <p className="text-slate-600 mt-3 max-w-xl">শ্রমিক ও নিয়োগকর্তারা তাদের বাস্তব অভিজ্ঞতা ভাগ করেন। প্রকাশিত গল্পগুলো যাচাই করে দেখুন।</p>

                <div className="mt-8 grid sm:grid-cols-2 gap-4">
                  {experiences.length ? experiences.map((experience) => (
                    <article key={experience.id} className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="font-semibold text-slate-900">{experience.headline}</h3>
                          <p className="text-xs text-slate-500 mt-1">{experience.user?.name} · {experience.occupation}</p>
                        </div>
                        <span className="shrink-0 inline-flex items-center gap-1 text-amber-600 text-sm font-semibold" aria-label={`${experience.rating} out of 5 stars`}>
                          <Star size={15} fill="currentColor" /> {experience.rating}
                        </span>
                      </div>
                      <p className="text-sm text-slate-600 leading-relaxed mt-4 line-clamp-4">{experience.story}</p>
                      {(experience.organization || experience.location) && <p className="text-xs text-slate-500 mt-4">{[experience.organization, experience.location].filter(Boolean).join(' · ')}</p>}
                    </article>
                  )) : (
                    <div className="sm:col-span-2 border border-dashed border-emerald-300 rounded-xl p-8 text-center text-slate-600">
                      <MessageSquareQuote size={24} className="mx-auto mb-2 text-emerald-700" />
                      <p className="font-semibold">এখনও কোনো অভিজ্ঞতা প্রকাশিত হয়নি</p>
                      <p className="text-sm mt-1">প্রথম গল্পটি আপনার হতে পারে।</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm lg:sticky lg:top-6">
                <h3 className="text-xl font-semibold text-slate-900">আপনার অভিজ্ঞতা শেয়ার করুন</h3>
                <p className="text-sm text-slate-500 mt-1">প্রতিটি গল্প প্রকাশের আগে মডারেটর যাচাই করবেন।</p>
                {isLoggedIn ? (
                  <form className="mt-5 space-y-4" onSubmit={handleExperienceSubmit}>
                    <label className="block text-sm font-semibold text-slate-700">
                      শিরোনাম
                      <input required minLength={4} maxLength={100} value={experienceForm.headline} onChange={(event) => setExperienceForm({ ...experienceForm, headline: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100" placeholder="যেমন: শ্রমিকআইডিতে নতুন কাজ পেলাম" />
                    </label>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <label className="block text-sm font-semibold text-slate-700">
                        পেশা
                        <input required minLength={2} maxLength={80} value={experienceForm.occupation || user?.workerProfile?.occupation || user?.employerProfile?.industry || ''} onChange={(event) => setExperienceForm({ ...experienceForm, occupation: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100" />
                      </label>
                      <label className="block text-sm font-semibold text-slate-700">
                        প্রতিষ্ঠান
                        <input maxLength={100} value={experienceForm.organization || user?.employerProfile?.companyName || ''} onChange={(event) => setExperienceForm({ ...experienceForm, organization: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100" />
                      </label>
                    </div>
                    <label className="block text-sm font-semibold text-slate-700">
                      জেলা বা অবস্থান
                      <input maxLength={100} value={experienceForm.location} onChange={(event) => setExperienceForm({ ...experienceForm, location: event.target.value })} className="mt-1.5 w-full rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100" />
                    </label>
                    <label className="block text-sm font-semibold text-slate-700">
                      আপনার গল্প
                      <textarea required minLength={40} maxLength={2000} rows={5} value={experienceForm.story} onChange={(event) => setExperienceForm({ ...experienceForm, story: event.target.value })} className="mt-1.5 w-full resize-y rounded-lg border border-slate-300 px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100" placeholder="আপনার কাজ খোঁজা, নিয়োগ বা কাজের অভিজ্ঞতা লিখুন (কমপক্ষে ৪০ অক্ষর)" />
                    </label>
                    <label className="block text-sm font-semibold text-slate-700">
                      রেটিং
                      <select value={experienceForm.rating} onChange={(event) => setExperienceForm({ ...experienceForm, rating: Number(event.target.value) })} className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm focus:border-emerald-600 focus:outline-none focus:ring-2 focus:ring-emerald-100">
                        {[5, 4, 3, 2, 1].map((rating) => <option key={rating} value={rating}>{rating} / 5</option>)}
                      </select>
                    </label>
                    {experienceMessage && <p role="status" className="text-sm text-emerald-700">{experienceMessage}</p>}
                    <button type="submit" disabled={experienceLoading} className="w-full flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 text-sm font-semibold text-white hover:bg-emerald-800 disabled:opacity-60">
                      <Send size={16} /> {experienceLoading ? 'জমা হচ্ছে...' : 'পর্যালোচনার জন্য জমা দিন'}
                    </button>
                  </form>
                ) : (
                  <div className="mt-5 rounded-lg bg-emerald-50 p-4 text-sm text-slate-700">
                    গল্প জমা দিতে আপনার অ্যাকাউন্টে লগইন করুন।
                    <Link to="/login" className="ml-1 font-semibold text-emerald-800 underline">লগইন করুন</Link>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        {/* 4. PLATFORM STATISTICS */}
        <section className="bg-slate-900 text-white py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
              <div className="space-y-2">
                <p className="text-3xl sm:text-4xl lg:text-5xl font-semibold text-emerald-400">১২,৮০০+</p>
                <p className="text-xs sm:text-sm text-slate-400 font-medium">নিবন্ধিত ও ভেরিফাইড শ্রমিক</p>
              </div>
              <div className="space-y-2">
                <p className="text-3xl sm:text-4xl lg:text-5xl font-semibold text-teal-400">১,২৫০+</p>
                <p className="text-xs sm:text-sm text-slate-400 font-medium">অনুমোদিত কোম্পানি ও নিয়োগকর্তা</p>
              </div>
              <div className="space-y-2">
                <p className="text-3xl sm:text-4xl lg:text-5xl font-semibold text-amber-400">৫,৪০০+</p>
                <p className="text-xs sm:text-sm text-slate-400 font-medium">সরাসরি কাজ সম্পন্ন</p>
              </div>
              <div className="space-y-2">
                <p className="text-3xl sm:text-4xl lg:text-5xl font-semibold text-blue-400">৯৮%</p>
                <p className="text-xs sm:text-sm text-slate-400 font-medium">শ্রমিক সন্তুষ্টি রেটিং</p>
              </div>
            </div>
          </div>
        </section>

        {/* 5. HOW IT WORKS (3 Simple Steps) */}
        <section className="py-16 lg:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-16">
            <h2 className="text-xs font-semibold text-emerald-600 mb-2">সহজ পদ্ধতি</h2>
            <h3 className="text-3xl sm:text-4xl font-semibold text-slate-900">
              কীভাবে ৩ ধাপে শুরু করবেন?
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-600 text-white font-semibold text-lg flex items-center justify-center mx-auto">
                ১
              </div>
              <h4 className="text-lg font-semibold text-slate-900">আইডি তৈরি করুন</h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                আপনার নাম, ফোন নম্বর, পেশা এবং দক্ষতা দিয়ে বিনামূল্যে মাত্র ২ মিনিটে রেজিস্ট্রেশন করুন।
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-600 text-white font-semibold text-lg flex items-center justify-center mx-auto">
                ২
              </div>
              <h4 className="text-lg font-semibold text-slate-900">ভেরিফিকেশন সম্পন্ন করুন</h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                জাতীয় পরিচয়পত্র ও অভিজ্ঞতার তথ্যের ভিত্তিতে আপনার প্রোফাইল ভেরিফাইড সিল পাবে।
              </p>
            </div>

            <div className="bg-white rounded-2xl p-8 border border-slate-200 text-center space-y-4">
              <div className="w-12 h-12 rounded-full bg-emerald-600 text-white font-semibold text-lg flex items-center justify-center mx-auto">
                ৩
              </div>
              <h4 className="text-lg font-semibold text-slate-900">কাজের সুযোগ নিন</h4>
              <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                সরাসরি বিভিন্ন কোম্পানি ও ঠিকাদারদের চাকরির সার্কুলারে ১-ক্লিকে আবেদন করুন।
              </p>
            </div>
          </div>
        </section>

        {/* 6. CALL TO ACTION (Worker & Employer Split) */}
        <section className="pb-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Worker CTA */}
            <div className="relative overflow-hidden bg-emerald-950 text-white rounded-2xl p-8 sm:p-12 flex flex-col justify-between border border-emerald-400/30 group">

              <div className="relative z-10 space-y-4 mb-8">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-white/20 rounded-full text-xs font-semibold text-emerald-100 border border-white/25 shadow-sm">

                  <span>শ্রমিকদের জন্য</span>
                </span>
                <h3 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-white leading-tight tracking-tight">
                  আজই আপনার ডিজিটাল <span className="text-amber-300 drop-shadow-sm">স্কিল পাসপোর্ট</span> তৈরি করুন
                </h3>
                <p className="text-emerald-50 text-sm sm:text-base leading-relaxed font-normal">
                  আপনার কাজের অভিজ্ঞতা ও দক্ষতা প্রমাণ করুন, জাতীয় ডাটাবেজে যুক্ত হোন এবং সরাসরি মর্যাদাপূর্ণ কাজের সুযোগ পান। সম্পূর্ণ ফ্রি রেজিস্ট্রেশন।
                </p>
              </div>

              <div className="relative z-10 pt-2">
                <Link to="/register/worker" className="inline-block w-full sm:w-auto">
                  <button className="w-full sm:w-auto px-8 py-4 bg-white hover:bg-emerald-50 text-emerald-950 font-semibold rounded-2xl text-base transition-colors duration-150 flex items-center justify-center gap-2 group-hover:ring-4 group-hover:ring-white/20">
                    <span>শ্রমিক হিসেবে যুক্ত হোন</span>
                    <ArrowRight size={18} className="text-emerald-700" />
                  </button>
                </Link>
              </div>
            </div>

            {/* Employer CTA */}
            <div className="relative overflow-hidden bg-slate-900 text-white rounded-2xl p-8 sm:p-12 flex flex-col justify-between border border-slate-700/80 group">

              <div className="relative z-10 space-y-4 mb-8">
                <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-emerald-500/20 rounded-full text-xs font-semibold text-emerald-300 border border-emerald-500/40 shadow-sm">
                  <Building2 size={14} className="text-emerald-400" />
                  <span>নিয়োগকর্তাদের জন্য</span>
                </span>
                <h3 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-white leading-tight tracking-tight">
                  আপনার প্রজেক্টের জন্য <span className="text-emerald-200">যাচাইকৃত কর্মী</span> নিয়োগ দিন
                </h3>
                <p className="text-slate-300 text-sm sm:text-base leading-relaxed font-normal">
                  নির্ভরযোগ্য, পুলিশ ভেরিফাইড ও দক্ষ কারিগরি পেশাদার খুঁজে নিন খুব সহজে। সরাসরি সার্কুলার পোস্ট করুন সম্পূর্ণ বিনামূল্যে।
                </p>
              </div>

              <div className="relative z-10 pt-2">
                <Link to="/register/employer" className="inline-block w-full sm:w-auto">
                  <button className="w-full sm:w-auto px-8 py-4 bg-white text-emerald-950 font-semibold rounded-2xl text-base transition-colors duration-150 flex items-center justify-center gap-2 group-hover:ring-4 group-hover:ring-emerald-500/30">
                    <span>নিয়োগকর্তা অ্যাকাউন্ট খুলুন</span>
                    <ArrowRight size={18} className="text-white" />
                  </button>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PublicLayout>
  );
};

export default HomePage;

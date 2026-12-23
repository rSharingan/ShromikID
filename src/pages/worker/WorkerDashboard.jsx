import { useState, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { LogoIcon } from '../../components/common';
import {
  LayoutDashboard,
  Award,
  Briefcase,
  User,
  Search,
  CheckCircle2,
  Clock,
  MapPin,
  Star,
  LogOut,
  Bell,
  ChevronRight,
  Download,
  QrCode,
  ShieldCheck,
  Building2,
  X,
  Phone,
  FileCheck,
  Sparkles,
  RefreshCw,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { recommendationsService } from '../../services/api';
import {
  toBengaliNumber,
  formatSalary,
  translateCategory,
  translateLocation,
} from '../../utils/formatters';

const TEMP_DURATION_UNITS = { hour: 'ঘণ্টা', day: 'দিন', week: 'সপ্তাহ', month: 'মাস' };
const TEMP_PAY_UNITS = { total: 'মোট', hour: 'প্রতি ঘণ্টা', day: 'প্রতিদিন', month: 'প্রতি মাস' };

function WorkerPhoto({ src, name, className }) {
  const [failedSrc, setFailedSrc] = useState(null);
  return (
    <div className={`flex shrink-0 items-center justify-center overflow-hidden rounded-xl text-2xl font-semibold ${className}`}>
      {src && src !== failedSrc ? (
        <img src={src} alt={name} className="h-full w-full object-cover" onError={() => setFailedSrc(src)} />
      ) : name.charAt(0)}
    </div>
  );
}

const WorkerDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [activeTab, setActiveTab] = useState('overview'); // 'overview' | 'applications' | 'history'
  const [sidebarOpen, setSidebarOpen] = useState(() => window.innerWidth >= 1024);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [showIdCardModal, setShowIdCardModal] = useState(false);
  const [contactModalJob, setContactModalJob] = useState(null);
  const [toastMessage, setToastMessage] = useState('');
  const [recTab, setRecTab] = useState('best'); // 'best' | 'permanent' | 'temporary'
  const [includeOther, setIncludeOther] = useState(false);
  const [recommendations, setRecommendations] = useState({
    permanentJobs: [],
    temporaryJobs: [],
    otherRelevantJobs: [],
    meta: null,
  });
  const [recLoading, setRecLoading] = useState(true);
  const [recError, setRecError] = useState('');
  const [recRevision, setRecRevision] = useState(0);

  const refreshRecommendations = () => {
    setRecLoading(true);
    setRecError('');
    setRecRevision((n) => n + 1);
  };

  useEffect(() => {
    if (!user?.id) return;
    let active = true;
    recommendationsService
      .getJobs({ includeOther, limit: 8 })
      .then((res) => {
        if (!active) return;
        if (!res?.success) throw new Error('সুপারিশকৃত কাজের তালিকা লোড করা যায়নি।');
        setRecommendations({
          permanentJobs: Array.isArray(res.permanentJobs) ? res.permanentJobs : [],
          temporaryJobs: Array.isArray(res.temporaryJobs) ? res.temporaryJobs : [],
          otherRelevantJobs: Array.isArray(res.otherRelevantJobs) ? res.otherRelevantJobs : [],
          meta: res.meta || null,
        });
        setRecError('');
      })
      .catch((err) => {
        if (!active) return;
        setRecError(err.message || 'সুপারিশকৃত কাজের তালিকা লোড করা যায়নি।');
      })
      .finally(() => {
        if (active) setRecLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id, includeOther, recRevision]);

  const isRecLoading = Boolean(user?.id) && recLoading;

  // Sample or state-driven applications
  const [applications, setApplications] = useState([
    {
      id: 'app-101',
      jobId: 'cmu4ex300000ohb2o0elssn6p',
      title: 'কমার্শিয়াল টাওয়ারের জন্য সিনিয়র ইন্ডাস্ট্রিয়াল ইলেকট্রিশিয়ান',
      company: 'এবিসি কনস্ট্রাকশন অ্যান্ড ডেভেলপমেন্ট',
      location: 'গুলশান এভিনিউ, ঢাকা',
      wage: '৳ ১,০০০ / দৈনিক',
      status: 'shortlisted', // 'shortlisted' | 'pending' | 'accepted' | 'rejected'
      appliedAt: '২ দিন আগে',
      interviewDate: '২০ সেপ্টেম্বর, সকাল ১০:০০ টা',
      contactPhone: '০১৭০০-১১২২৩৩',
    },
    {
      id: 'app-102',
      jobId: 'cmu4ex300000phb2o0elssn6q',
      title: 'এইচটি ও এলটি প্যানেল বোর্ড ওয়্যারিং স্পেশালিস্ট',
      company: 'মেঘনা গ্রুপ অব ইন্ডাস্ট্রিজ',
      location: 'মেঘনা ঘাট, নারায়ণগঞ্জ',
      wage: '৳ ৩০,০০০ / মাসিক',
      status: 'pending',
      appliedAt: '৪ দিন আগে',
      interviewDate: null,
      contactPhone: '০১৮০০-৪৪৫৫৬৬',
    },
    {
      id: 'app-103',
      jobId: 'cmu4ex300000qhb2o0elssn6r',
      title: 'সাবস্টেশন মেইনটেন্যান্স ও জেনারেটর অপারেটর',
      company: 'প্রিমিয়ার সিভিল ইঞ্জিনিয়ার্স লিঃ',
      location: 'মিরপুর-১০, ঢাকা',
      wage: '৳ ৯৫০ / দৈনিক',
      status: 'accepted',
      appliedAt: '১ সপ্তাহ আগে',
      interviewDate: 'অনুমোদন সম্পন্ন (যোগদানের তারিখ: ০১ অক্টোবর)',
      contactPhone: '০১৯০০-৭৭৮৮৯৯',
    },
  ]);

  // Notifications
  const [notificationsList] = useState([
    {
      id: 1,
      title: 'ইন্টারভিউ কল - এবিসি কনস্ট্রাকশন',
      message: 'আপনার সিনিয়র ইলেকট্রিশিয়ান পদের আবেদনটি শর্টলিস্ট করা হয়েছে। ২০ সেপ্টেম্বর সকাল ১০টায় উপস্থিত থাকুন।',
      time: '২ ঘণ্টা আগে',
      unread: true,
    },
    {
      id: 2,
      title: 'এনআইডি ও স্কিল ভেরিফিকেশন সম্পন্ন',
      message: 'অভিনন্দন! আপনার জাতীয় স্কিল পাসপোর্ট ১০০% ভেরিফাইড হয়েছে।',
      time: '১ দিন আগে',
      unread: false,
    },
  ]);

  const bestMatches = [
    ...recommendations.permanentJobs,
    ...recommendations.temporaryJobs,
  ].sort((a, b) => (b.matchScore || 0) - (a.matchScore || 0));

  const visibleRecommendations =
    recTab === 'permanent'
      ? recommendations.permanentJobs
      : recTab === 'temporary'
      ? recommendations.temporaryJobs
      : bestMatches;

  // Work History
  const workHistory = [
    {
      id: 1,
      company: 'এবিসি কনস্ট্রাকশন',
      role: 'প্রধান ইলেকট্রিক্যাল টেকনিশিয়ান',
      duration: 'মার্চ ২০২৩ - আগস্ট ২০২৪',
      rating: 5,
      review: 'অত্যন্ত দক্ষ এবং দায়িত্বশীল কর্মী। ৩-ফেজ লাইন ও প্যানেল বোর্ড স্থাপনে নিখুঁত কাজ উপহার দিয়েছেন।',
    },
    {
      id: 2,
      company: 'মেঘনা এগ্রো মিলস',
      role: 'সাবস্টেশন সহকারী',
      duration: 'জানুয়ারি ২০২২ - ফেব্রুয়ারি ২০২৩',
      rating: 5,
      review: 'সময়নিষ্ঠ ও সৎ কর্মী। ভবিষ্যতে যেকোনো রক্ষণাবেক্ষণের কাজে আমরা উনাকে প্রাধান্য দিব।',
    },
  ];

  const profile = user?.workerProfile || {};
  const userName = user?.name || 'মোঃ রহিম উদ্দিন';
  const occupation = profile.occupation || 'সিনিয়র ইন্ডাস্ট্রিয়াল ইলেকট্রিশিয়ান';
  const location = profile.district ? `${profile.district}, ${profile.division || ''}` : 'মিরপুর, ঢাকা';
  const isVerified = user?.verificationStatus === 'verified';
  const nidNumber = user?.nidNumber || profile.nidNumber || '19922692019000123';
  const experienceYears = profile.experienceYears || 7;

  const handleCancelApplication = (appId) => {
    setApplications((prev) => prev.filter((app) => app.id !== appId));
    setToastMessage('কাজের আবেদন সফলভাবে প্রত্যাহার করা হয়েছে!');
    setTimeout(() => setToastMessage(''), 4000);
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarNavItems = [
    { id: 'temporary', label: 'জরুরি ও অস্থায়ী কাজ', icon: <Briefcase size={18} />, external: '/temporary-work' },
    { id: 'overview', label: 'ড্যাশবোর্ড সারসংক্ষেপ', icon: <LayoutDashboard size={18} /> },
    { id: 'applications', label: 'আমার আবেদনসমূহ', icon: <Briefcase size={18} /> },
    { id: 'history', label: 'কাজের ইতিহাস ও রিভিউ', icon: <FileCheck size={18} /> },
    { id: 'passport', label: 'ডিজিটাল স্কিল পাসপোর্ট', icon: <Award size={18} />, external: '/worker/skill-passport' },
    { id: 'jobs', label: 'চাকরির সার্কুলার খুঁজুন', icon: <Search size={18} />, external: '/jobs' },
    { id: 'profile', label: 'আমার প্রোফাইল ও এনআইডি', icon: <User size={18} />, external: '/worker/profile' },
  ];

  return (
    <div className="passport-dashboard flex h-screen bg-[#f5f6f5] text-slate-800 font-sans overflow-hidden">
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 bg-emerald-700 text-white px-5 py-3.5 rounded-2xl flex items-center gap-3 border border-emerald-600 text-xs sm:text-sm font-semibold">
          <CheckCircle2 size={18} />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. CLEAN WORKER SIDEBAR */}
      {/* ======================================================== */}
      {sidebarOpen && (
        <button type="button" aria-label="মেনু বন্ধ করুন" onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 z-40 bg-black/30 md:hidden" />
      )}
      <aside
        className={`${
          sidebarOpen ? 'flex w-64' : 'hidden md:flex md:w-20'
        } bg-white border-r border-slate-200 transition-colors duration-150 flex-col fixed h-screen z-40 shadow-sm`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-600 rounded-xl flex items-center justify-center text-white flex-shrink-0">
              <LogoIcon size={24} />
            </div>
            {sidebarOpen && (
              <div className="flex flex-col">
                <span className="font-semibold text-base text-slate-900 leading-tight">
                  শ্রমিক<span className="text-emerald-600">আইডি</span>
                </span>
                <span className="text-xs font-semibold text-slate-500 tracking-widest">
                  শ্রমিক ড্যাশবোর্ড
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Worker Mini Profile in Sidebar */}
        {sidebarOpen && (
          <div className="p-4 mx-3 my-2 bg-emerald-50/70 border border-emerald-100 rounded-2xl">
            <p className="font-semibold text-slate-900 text-xs truncate">{userName}</p>
            <p className="text-xs text-emerald-800 font-medium truncate mt-0.5">{occupation}</p>
            <div className="mt-2 flex items-center gap-1 text-xs text-emerald-900 font-semibold bg-emerald-200/70 px-2 py-0.5 rounded-md w-fit">
              <ShieldCheck size={12} />
              <span>{isVerified ? 'যাচাইকৃত শ্রমিক' : 'শ্রমিক'}</span>
            </div>
          </div>
        )}

        {/* Sidebar Nav Items */}
        <nav className="flex-1 overflow-y-auto py-3 px-3 space-y-1 custom-scrollbar">
          {sidebarNavItems.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  if (item.external) {
                    navigate(item.external);
                  } else {
                    setActiveTab(item.id);
                  }
                }}
                className={`w-full px-3 py-2 rounded-lg flex items-center gap-2 transition-colors text-sm font-semibold ${
                  isActive
                    ? 'bg-emerald-800 text-white shadow-sm'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
                title={item.label}
              >
                <span className={isActive ? 'text-white' : 'text-slate-500'}>
                  {item.icon}
                </span>
                {sidebarOpen && <span>{item.label}</span>}
              </button>
            );
          })}
        </nav>

        {/* Logout Button */}
        <div className="p-4 border-t border-slate-100">
          <button
            onClick={handleLogout}
            className={`w-full py-2.5 px-3 rounded-xl border border-slate-200 hover:border-rose-300 text-slate-600 hover:text-rose-600 hover:bg-rose-50 transition-colors flex items-center gap-2 text-xs font-semibold ${
              !sidebarOpen ? 'justify-center' : ''
            }`}
          >
            <LogOut size={16} />
            {sidebarOpen && <span>লগআউট</span>}
          </button>
        </div>
      </aside>

      {/* ======================================================== */}
      {/* 2. MAIN CONTENT AREA */}
      {/* ======================================================== */}
      <div className={`${sidebarOpen ? 'md:ml-64' : 'md:ml-20'} flex-1 flex flex-col overflow-hidden transition-colors duration-150`}>
        {/* Clean Header Bar */}
        <header className="bg-white border-b border-slate-200 px-4 sm:px-6 py-3 flex items-center justify-between z-30">
          <div className="flex items-center gap-3">
            <button
              aria-label="মেনু" aria-expanded={sidebarOpen} onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-slate-100 rounded-xl text-slate-500 hover:text-slate-800 transition-colors border border-slate-200"
            >
              <LayoutDashboard size={18} />
            </button>
            <div>
              <h1 className="text-lg sm:text-xl font-semibold text-slate-900 tracking-tight">
                {activeTab === 'overview' && 'আমার কাজ'}
                {activeTab === 'applications' && 'আমার সক্রিয় কাজের আবেদনসমূহ'}
                {activeTab === 'history' && 'কাজের পূর্ববর্তী ইতিহাস ও ক্লায়েন্ট রিভিউ'}
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                ডিজিটাল পরিচয়পত্র, স্কিল ভেরিফিকেশন ও চাকরির আবেদন ব্যবস্থাপনা
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            {/* Quick QR ID Card Button */}
            <button
              onClick={() => setShowIdCardModal(true)}
              className="px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-semibold flex items-center gap-2 transition-colors shadow-sm"
            >
              <QrCode size={16} className="text-emerald-700" />
              <span className="hidden sm:inline">ডিজিটাল আইডি কার্ড</span>
            </button>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setNotificationsOpen(!notificationsOpen)}
                className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200 transition-colors relative"
                title="বিজ্ঞপ্তি"
              >
                <Bell size={18} />
                {notificationsList.some((n) => n.unread) && (
                  <span className="w-2.5 h-2.5 bg-emerald-600 rounded-full absolute top-1.5 right-1.5 border-2 border-white" />
                )}
              </button>

              {/* Notification Dropdown */}
              {notificationsOpen && (
                <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-2xl p-4 z-50 space-y-3 animate-fadeIn">
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                    <span className="text-xs font-semibold text-slate-900">বিজ্ঞপ্তিসমূহ</span>
                    <button
                      onClick={() => setNotificationsOpen(false)}
                      className="text-slate-400 hover:text-slate-600"
                    >
                      <X size={16} />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {notificationsList.map((notif) => (
                      <div
                        key={notif.id}
                        className={`p-3 rounded-xl border text-xs space-y-1 ${
                          notif.unread
                            ? 'bg-emerald-50/80 border-emerald-200'
                            : 'bg-slate-50 border-slate-200'
                        }`}
                      >
                        <p className="font-semibold text-slate-900">{notif.title}</p>
                        <p className="text-slate-600 text-xs leading-relaxed">{notif.message}</p>
                        <span className="text-xs text-slate-400 block pt-1">{notif.time}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Dashboard Main Content Body */}
        <main className="flex-1 overflow-y-auto bg-[#f5f6f5] p-4 sm:p-6 space-y-6 custom-scrollbar">
          {/* -------------------------------------------------------- */}
          {/* TAB 1: OVERVIEW */}
          {/* -------------------------------------------------------- */}
          {activeTab === 'overview' && (
            <div className="space-y-6">
              {/* Welcome Banner Card */}
              <div className="passport-profile bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 flex flex-col xl:flex-row items-start xl:items-center justify-between gap-6">
                <div className="flex items-center gap-5">
                  <WorkerPhoto src={user?.avatar} name={userName} className="h-12 w-12 sm:h-16 sm:w-16 bg-emerald-800 text-white" />
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h2 className="text-xl sm:text-2xl font-semibold text-slate-900">{userName}</h2>
                      <span className="text-xs bg-emerald-100 text-emerald-900 font-semibold px-2.5 py-0.5 rounded-full flex items-center gap-1 border border-emerald-200">
                        <ShieldCheck size={13} className="text-emerald-700" /> {isVerified ? 'এনআইডি সত্যায়িত' : 'যাচাই বাকি'}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-slate-600 font-semibold">
                      {occupation} • {location} • অভিজ্ঞতা: {toBengaliNumber(experienceYears)} বছর
                    </p>
                    <p className="text-xs text-slate-400 font-mono">
                      শ্রমিক আইডি নম্বর: <strong className="text-slate-700">{user?.id || 'SHR-W-2026-000201'}</strong>
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 w-full md:w-auto">
                  <button
                    onClick={() => setShowIdCardModal(true)}
                    className="flex-1 md:flex-initial px-4 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
                  >
                    <QrCode size={16} />
                    <span>আইডি কার্ড দেখুন</span>
                  </button>
                  <Link
                    to="/jobs"
                    className="flex-1 md:flex-initial px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-800 font-semibold rounded-xl text-xs flex items-center justify-center gap-2 transition-colors border border-slate-300"
                  >
                    <Search size={16} />
                    <span>নতুন কাজ খুঁজুন</span>
                  </Link>
                </div>
              </div>

              {/* 4 Clean Metric Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-px overflow-hidden rounded-2xl border border-slate-200 bg-slate-200">
                <div
                  onClick={() => setActiveTab('applications')}
                  className="bg-white p-4 sm:p-5 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-600">মোট কাজের আবেদন</span>
                  </div>
                  <p className="text-2xl font-semibold text-slate-900">{toBengaliNumber(applications.length)} টি</p>
                  <p className="text-sm text-slate-600 mt-1">সক্রিয় প্রক্রিয়াকরণ</p>
                </div>

                <div
                  onClick={() => setActiveTab('applications')}
                  className="bg-white p-4 sm:p-5 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-600">শর্টলিস্টেড ও ডাক</span>
                  </div>
                  <p className="text-2xl font-semibold text-emerald-700">
                    {toBengaliNumber(applications.filter((a) => a.status === 'shortlisted' || a.status === 'accepted').length)} টি
                  </p>
                  <p className="text-xs text-emerald-600 mt-1">সাক্ষাৎকারের আমন্ত্রণ</p>
                </div>

                <div
                  onClick={() => setActiveTab('history')}
                  className="bg-white p-4 sm:p-5 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-600">সম্পন্ন কন্ট্রাক্ট</span>
                  </div>
                  <p className="text-2xl font-semibold text-slate-900">{toBengaliNumber(12)} টি</p>
                  <p className="text-sm text-slate-600 mt-1">১০০% সফল ডেলিভারি</p>
                </div>

                <div
                  onClick={() => navigate('/worker/skill-passport')}
                  className="bg-white p-4 sm:p-5 hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-sm font-medium text-slate-600">স্কিল রেটিং</span>
                  </div>
                  <div className="flex items-center gap-1.5 text-2xl font-semibold text-slate-900">
                    <span>৪.৯</span>
                    <div className="flex text-amber-500">
                      {[...Array(5)].map((_, i) => (
                        <Star key={i} size={12} className="fill-amber-400" />
                      ))}
                    </div>
                  </div>
                  <p className="text-sm text-slate-600 mt-1">২৮ টি ক্লায়েন্ট রিভিউ</p>
                </div>
              </div>

              {/* Active Applications Section */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">আপনার সাম্প্রতিক চাকরির আবেদন ট্র্যাকিং</h3>
                    <p className="text-xs text-slate-500">নিয়োগকর্তাদের মূল্যায়ন ও ইন্টারভিউ অবস্থা</p>
                  </div>
                  <button
                    onClick={() => setActiveTab('applications')}
                    className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                  >
                    <span>সকল আবেদন ({toBengaliNumber(applications.length)})</span>
                    <ChevronRight size={14} />
                  </button>
                </div>

                <div className="space-y-3">
                  {applications.slice(0, 2).map((app) => (
                    <div
                      key={app.id}
                      className="p-4 bg-slate-50 rounded-2xl border border-slate-200/80 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h4 className="font-semibold text-slate-900 text-sm">{app.title}</h4>
                          {app.status === 'shortlisted' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-xs border border-emerald-200">
                              শর্টলিস্টেড
                            </span>
                          )}
                          {app.status === 'pending' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold text-xs border border-amber-200">
                              পর্যালোচনাধীন
                            </span>
                          )}
                          {app.status === 'accepted' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold text-xs border border-blue-200">
                              অনুমোদিত
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 flex items-center gap-2">
                          <Building2 size={13} className="text-slate-400" />
                          <span>{app.company}</span>
                          <span>•</span>
                          <MapPin size={13} className="text-slate-400" />
                          <span>{app.location}</span>
                        </p>
                        {app.interviewDate && (
                          <p className="text-xs text-emerald-700 font-semibold flex items-center gap-1.5 pt-1">
                            <Clock size={13} />
                            <span>ইন্টারভিউ / রিপোর্ট সময়: {app.interviewDate}</span>
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                        <button
                          onClick={() => setContactModalJob(app)}
                          className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold transition-colors"
                        >
                          কোম্পানি যোগাযোগ
                        </button>
                        <button
                          onClick={() => handleCancelApplication(app.id)}
                          className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-semibold transition-colors"
                          title="আবেদন প্রত্যাহার করুন"
                        >
                          প্রত্যাহার
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Personalized Job Recommendations */}
              <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                      <Sparkles size={16} className="text-emerald-600" />
                      <span>আপনার পেশার জন্য বাছাইকৃত কাজ</span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      {recommendations.meta?.matchedDomains?.length
                        ? `পেশা ফিল্টার: ${recommendations.meta.matchedDomains.map((d) => d.label).join(', ')}`
                        : 'আপনার পেশা ও দক্ষতা অনুযায়ী স্বয়ংক্রিয়ভাবে বাছাইকৃত'}
                    </p>
                  </div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <label className="flex items-center gap-1.5 text-xs font-medium text-slate-600 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={includeOther}
                        onChange={(e) => {
                          setRecLoading(true);
                          setIncludeOther(e.target.checked);
                        }}
                        className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                      />
                      <span>অন্য পেশার কাজ দেখুন</span>
                    </label>
                    <button
                      type="button"
                      onClick={refreshRecommendations}
                      className="text-xs font-semibold text-slate-500 hover:text-emerald-700 flex items-center gap-1"
                      title="রিফ্রেশ করুন"
                    >
                      <RefreshCw size={13} className={isRecLoading ? 'animate-spin' : ''} />
                      <span>রিফ্রেশ</span>
                    </button>
                    <Link
                      to="/jobs"
                      className="text-xs font-semibold text-emerald-700 hover:text-emerald-800 flex items-center gap-1"
                    >
                      <span>সকল সার্কুলার</span>
                      <ChevronRight size={14} />
                    </Link>
                  </div>
                </div>

                {/* Recommendation Filter Tabs */}
                <div className="flex flex-wrap items-center gap-2">
                  {[
                    { id: 'best', label: `সেরা মিল (${toBengaliNumber(bestMatches.length)})` },
                    { id: 'permanent', label: `স্থায়ী কাজ (${toBengaliNumber(recommendations.permanentJobs.length)})` },
                    { id: 'temporary', label: `জরুরি ও অস্থায়ী (${toBengaliNumber(recommendations.temporaryJobs.length)})` },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setRecTab(tab.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                        recTab === tab.id
                          ? 'bg-emerald-800 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {isRecLoading ? (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {[0, 1].map((idx) => (
                      <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 animate-pulse space-y-3">
                        <div className="h-4 w-24 bg-slate-200 rounded" />
                        <div className="h-5 w-3/4 bg-slate-200 rounded" />
                        <div className="h-3 w-1/2 bg-slate-200 rounded" />
                        <div className="h-8 w-full bg-slate-200 rounded-xl" />
                      </div>
                    ))}
                  </div>
                ) : recError ? (
                  <div className="p-5 bg-rose-50 border border-rose-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-rose-800">
                    <span>{recError}</span>
                    <button
                      type="button"
                      onClick={refreshRecommendations}
                      className="px-3 py-1.5 bg-white border border-rose-300 rounded-lg font-semibold hover:bg-rose-100"
                    >
                      আবার চেষ্টা করুন
                    </button>
                  </div>
                ) : visibleRecommendations.length === 0 ? (
                  <div className="p-6 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-2.5">
                    <p className="text-sm font-semibold text-slate-700">
                      এই মুহূর্তে আপনার পেশার সাথে মিলে এমন কোনো নতুন কাজ নেই
                    </p>
                    <p className="text-xs text-slate-500">
                      অন্য পেশার কাজ দেখতে উপরের “অন্য পেশার কাজ দেখুন” চালু করুন অথবা সকল সার্কুলার ঘুরে দেখুন।
                    </p>
                    <div className="flex items-center justify-center gap-2 pt-1">
                      {!includeOther && (
                        <button
                          type="button"
                          onClick={() => {
                            setRecLoading(true);
                            setIncludeOther(true);
                          }}
                          className="px-3.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold"
                        >
                          অন্য পেশার কাজ দেখুন
                        </button>
                      )}
                      <Link
                        to="/jobs"
                        className="px-3.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-xl text-xs font-semibold"
                      >
                        সকল সার্কুলার দেখুন
                      </Link>
                    </div>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {visibleRecommendations.map((job) => {
                      const isTemp = job.jobType === 'temporary';
                      const companyName = isTemp
                        ? 'অস্থায়ী কাজের বিজ্ঞপ্তি'
                        : job.employer?.employerProfile?.companyName || job.employer?.name || 'যাচাইকৃত প্রতিষ্ঠান';
                      const jobLocation = translateLocation(job.district || job.division || 'বাংলাদেশ');
                      const payText = isTemp
                        ? `${TEMP_PAY_UNITS[job.payUnit] || ''} ৳${toBengaliNumber(Number(job.pay || 0).toLocaleString('en-IN'))}`
                        : formatSalary(job.salaryMin, job.salaryMax, job.salaryType);

                      return (
                        <div
                          key={`${job.jobType}-${job.id}`}
                          className="p-4 bg-slate-50/80 hover:bg-slate-50 rounded-2xl border border-slate-200 transition-colors flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="text-xs font-semibold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-md">
                                  {isTemp ? job.tradeLabel : translateCategory(job.category)}
                                </span>
                                {isTemp && (
                                  <span className={`text-xs font-semibold px-2 py-0.5 rounded-md ${
                                    job.urgent ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                                  }`}>
                                    {job.urgent ? 'জরুরি অস্থায়ী' : 'অস্থায়ী'}
                                  </span>
                                )}
                              </div>
                              <span className="text-xs font-semibold text-emerald-900 bg-white border border-emerald-200 px-2 py-0.5 rounded-full">
                                {toBengaliNumber(job.matchScore)}% মিল
                              </span>
                            </div>

                            <div>
                              <h4 className="font-semibold text-slate-900 text-sm">
                                {isTemp
                                  ? `${job.tradeLabel} (${toBengaliNumber(job.duration)} ${TEMP_DURATION_UNITS[job.durationUnit] || ''})`
                                  : job.title}
                              </h4>
                              <p className="text-xs text-slate-500 mt-0.5">{companyName} • {jobLocation}</p>
                            </div>

                            {Array.isArray(job.reasons) && job.reasons.length > 0 && (
                              <div className="bg-white border border-slate-200/80 rounded-xl p-2.5 space-y-1">
                                <p className="text-[11px] font-semibold text-emerald-800">কেন এটি আপনার সাথে মিলেছে:</p>
                                <ul className="space-y-0.5">
                                  {job.reasons.slice(0, 3).map((reason, idx) => (
                                    <li key={idx} className="text-xs text-slate-600 flex items-start gap-1.5">
                                      <CheckCircle2 size={12} className="text-emerald-600 mt-0.5 flex-shrink-0" />
                                      <span>{reason}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>

                          <div className="flex items-center justify-between pt-2 border-t border-slate-200/60 text-xs gap-2">
                            <span className="font-semibold text-emerald-700">{payText}</span>
                            {isTemp ? (
                              <button
                                type="button"
                                onClick={() => navigate('/temporary-work')}
                                className="px-3.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white font-semibold rounded-xl text-xs transition-colors"
                              >
                                বিস্তারিত দেখুন
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => navigate(`/jobs/${job.id}`)}
                                className={`px-3.5 py-1.5 font-semibold rounded-xl text-xs transition-colors ${
                                  job.hasApplied
                                    ? 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                                    : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                                }`}
                              >
                                {job.hasApplied ? 'আবেদন করা হয়েছে' : 'আবেদন করুন'}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Separate Explore Other Professions Section */}
                {includeOther && !isRecLoading && recommendations.otherRelevantJobs.length > 0 && (
                  <div className="pt-4 border-t border-slate-200 space-y-3">
                    <div>
                      <h4 className="text-sm font-semibold text-slate-800">অন্য পেশার কাজ (অন্বেষণ)</h4>
                      <p className="text-xs text-slate-500">
                        এগুলো আপনার বর্তমান পেশার বাইরের সক্রিয় সার্কুলার—শুধু অন্বেষণের জন্য আলাদাভাবে দেখানো হচ্ছে।
                      </p>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {recommendations.otherRelevantJobs.map((job) => (
                        <div
                          key={`other-${job.id}`}
                          className="p-4 bg-white rounded-2xl border border-dashed border-slate-300 flex flex-col justify-between gap-2.5"
                        >
                          <div>
                            <span className="text-xs font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                              {translateCategory(job.category)}
                            </span>
                            <h5 className="font-semibold text-slate-800 text-sm mt-1.5">{job.title}</h5>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {job.employer?.employerProfile?.companyName || job.employer?.name || 'প্রতিষ্ঠান'} • {translateLocation(job.district || job.division || 'বাংলাদেশ')}
                            </p>
                          </div>
                          <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                            <span className="font-semibold text-slate-700">
                              {formatSalary(job.salaryMin, job.salaryMax, job.salaryType)}
                            </span>
                            <button
                              type="button"
                              onClick={() => navigate(`/jobs/${job.id}`)}
                              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white font-semibold rounded-xl text-xs"
                            >
                              সার্কুলার দেখুন
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* -------------------------------------------------------- */}
          {/* TAB 2: ALL APPLICATIONS */}
          {/* -------------------------------------------------------- */}
          {activeTab === 'applications' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">সকল চাকরির আবেদনপত্র</h3>
                  <p className="text-xs text-slate-500">আপনার জমা দেওয়া সমস্ত নিয়োগ আবেদনের লাইভ অবস্থা</p>
                </div>
                <Link
                  to="/jobs"
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2"
                >
                  <Search size={14} />
                  <span>নতুন কাজ খুঁজুন</span>
                </Link>
              </div>

              {applications.length === 0 ? (
                <div className="text-center py-12 text-slate-400 space-y-3">
                  <Briefcase size={36} className="mx-auto text-slate-300" />
                  <p className="font-semibold text-slate-700 text-sm">কোনো সক্রিয় আবেদন নেই</p>
                  <p className="text-xs text-slate-500">সার্কুলার তালিকা থেকে আপনার পছন্দের কাজে এখনই আবেদন করুন।</p>
                  <Link to="/jobs">
                    <button className="px-4 py-2 bg-emerald-800 text-white font-semibold rounded-xl text-xs">
                      সার্কুলার দেখুন
                    </button>
                  </Link>
                </div>
              ) : (
                <div className="space-y-3">
                  {applications.map((app) => (
                    <div
                      key={app.id}
                      className="p-5 bg-slate-50 rounded-2xl border border-slate-200 flex flex-col md:flex-row items-start md:items-center justify-between gap-4"
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <h4 className="font-semibold text-slate-900 text-base">{app.title}</h4>
                          {app.status === 'shortlisted' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold text-xs border border-emerald-200">
                              শর্টলিস্টেড
                            </span>
                          )}
                          {app.status === 'pending' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold text-xs border border-amber-200">
                              পর্যালোচনাধীন
                            </span>
                          )}
                          {app.status === 'accepted' && (
                            <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 font-semibold text-xs border border-blue-200">
                              অনুমোদিত
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 flex items-center gap-3">
                          <span className="font-semibold text-slate-900">{app.company}</span>
                          <span>•</span>
                          <span>{app.location}</span>
                          <span>•</span>
                          <span className="text-emerald-700 font-semibold">মজুরি: {app.wage}</span>
                        </p>
                        {app.interviewDate && (
                          <div className="p-2.5 bg-emerald-50 rounded-xl border border-emerald-200 text-xs text-emerald-900 font-semibold flex items-center gap-2 mt-2">
                            <Clock size={14} className="text-emerald-700 flex-shrink-0" />
                            <span>ইন্টারভিউ / সাক্ষাৎকারের নোটিশ: {app.interviewDate}</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 w-full md:w-auto justify-end">
                        <button
                          onClick={() => setContactModalJob(app)}
                          className="px-3.5 py-2 bg-white hover:bg-slate-100 text-slate-700 border border-slate-300 rounded-xl text-xs font-semibold transition-colors"
                        >
                          যোগাযোগ
                        </button>
                        <button
                          onClick={() => handleCancelApplication(app.id)}
                          className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 rounded-xl text-xs font-semibold transition-colors"
                        >
                          বাতিল করুন
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* -------------------------------------------------------- */}
          {/* TAB 3: WORK HISTORY & REVIEWS */}
          {/* -------------------------------------------------------- */}
          {activeTab === 'history' && (
            <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5">
              <div className="pb-4 border-b border-slate-100">
                <h3 className="text-lg font-semibold text-slate-900">কাজের পূর্ববর্তী চুক্তি ও সত্যায়িত রিভিউ</h3>
                <p className="text-xs text-slate-500">আপনার সম্পন্নকৃত প্রকল্প ও ক্লায়েন্ট ফিডব্যাক</p>
              </div>

              <div className="space-y-4">
                {workHistory.map((item) => (
                  <div key={item.id} className="p-5 bg-slate-50 rounded-2xl border border-slate-200 space-y-2.5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                      <div>
                        <h4 className="font-semibold text-slate-900 text-sm">{item.company}</h4>
                        <p className="text-xs text-slate-500">{item.role} • {item.duration}</p>
                      </div>
                      <div className="flex items-center gap-1 text-amber-500">
                        {[...Array(item.rating)].map((_, i) => (
                          <Star key={i} size={14} className="fill-amber-400" />
                        ))}
                      </div>
                    </div>
                    <p className="text-xs text-slate-700 bg-white p-3.5 rounded-xl border border-slate-200/80 leading-relaxed italic">
                      "{item.review}"
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>

      {/* ======================================================== */}
      {/* 3. DIGITAL WORKER QR ID CARD MODAL */}
      {/* ======================================================== */}
      {showIdCardModal && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 space-y-5 border border-slate-200 animate-fadeIn">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold text-sm">
                <ShieldCheck size={18} className="text-emerald-600" />
                <span>অফিসিয়াল ডিজিটাল শ্রমিক আইডি</span>
              </div>
              <button
                onClick={() => setShowIdCardModal(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X size={18} />
              </button>
            </div>

            {/* Visual ID Card Preview */}
            <div className="bg-[#104739] text-white rounded-2xl p-5 relative overflow-hidden space-y-4">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-semibold text-emerald-200 block">
                    গণপ্রজাতন্ত্রী বাংলাদেশ অনুমোদিত
                  </span>
                  <h3 className="text-lg font-semibold text-white leading-tight">শ্রমিক আইডি কার্ড</h3>
                </div>
                <div className="w-8 h-8 bg-emerald-700/80 rounded-lg flex items-center justify-center text-white border border-emerald-500/40">
                  <LogoIcon size={18} />
                </div>
              </div>

              <div className="flex items-center gap-4 pt-1">
                <WorkerPhoto src={user?.avatar} name={userName} className="h-16 w-16 bg-white text-emerald-900" />
                <div className="space-y-0.5">
                  <h4 className="font-semibold text-base text-white">{userName}</h4>
                  <p className="text-xs text-emerald-100 font-medium">{occupation}</p>
                  <p className="text-xs text-emerald-200 font-mono">এনআইডি: {nidNumber}</p>
                </div>
              </div>

              <div className="pt-3 border-t border-emerald-700/60 flex items-center justify-between text-xs">
                <div>
                  <span className="text-emerald-300 block text-xs">অবস্থান / জেলা:</span>
                  <span className="font-semibold">{location}</span>
                </div>
                <div className="bg-white p-1.5 rounded-lg shadow-sm">
                  <QrCode size={36} className="text-emerald-950" />
                </div>
              </div>
            </div>

            <div className="flex gap-2.5 pt-1">
              <button
                onClick={() => {
                  window.print();
                }}
                className="flex-1 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white font-semibold rounded-xl text-xs flex items-center justify-center gap-2 shadow-sm transition-colors"
              >
                <Download size={15} />
                <span>আইডি কার্ড ডাউনলোড / প্রিন্ট</span>
              </button>
              <button
                onClick={() => setShowIdCardModal(false)}
                className="py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs transition-colors"
              >
                বন্ধ করুন
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ======================================================== */}
      {/* 4. COMPANY CONTACT MODAL */}
      {/* ======================================================== */}
      {contactModalJob && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 space-y-4 border border-slate-200 animate-fadeIn">
            <div className="flex items-center justify-between pb-2 border-b border-slate-100">
              <h3 className="font-semibold text-slate-900 text-sm">নিয়োগকারী প্রতিষ্ঠানের যোগাযোগ</h3>
              <button onClick={() => setContactModalJob(null)} className="text-slate-400 hover:text-slate-600">
                <X size={18} />
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <p className="font-semibold text-slate-900 text-sm">{contactModalJob.company}</p>
              <p className="text-slate-500">পদবী: {contactModalJob.title}</p>
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2 mt-3">
                <div className="flex items-center gap-2 text-slate-700">
                  <Phone size={14} className="text-emerald-600" />
                  <span className="font-semibold font-mono">{contactModalJob.contactPhone}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700">
                  <MapPin size={14} className="text-emerald-600" />
                  <span>{contactModalJob.location}</span>
                </div>
              </div>
            </div>

            <button
              onClick={() => setContactModalJob(null)}
              className="w-full py-2.5 bg-emerald-800 text-white rounded-xl font-semibold text-xs hover:bg-emerald-700 transition-colors"
            >
              ঠিক আছে
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default WorkerDashboard;

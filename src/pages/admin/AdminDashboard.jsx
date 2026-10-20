import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Badge, LogoIcon } from '../../components/common';
import {
  LayoutDashboard,
  Users,
  Building2,
  Briefcase,
  FileCheck,
  ShieldCheck,
  BarChart3,
  Settings,
  LogOut,
  RefreshCw,
  Clock,
  TrendingUp,
  Activity,
  CheckCircle2,
  FileSpreadsheet,
  Database,
  Server,
  ChevronRight,
  Eye,
  Check,
  RotateCcw,
  MessageSquareQuote,
  Star,
} from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { adminService, experiencesService } from '../../services/api';
import { toBengaliNumber } from '../../utils/formatters';

const AdminDashboard = () => {
  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [loading, setLoading] = useState(false);
  const [timeRange, setTimeRange] = useState('6m'); // '6m' | '1y'
  const [activeChartPoint, setActiveChartPoint] = useState(null);
  const [actionLoading, setActionLoading] = useState(null);
  const [successToast, setSuccessToast] = useState('');

  const [statsData, setStatsData] = useState({
    totalWorkers: 0,
    totalEmployers: 0,
    verifiedWorkers: 0,
    pendingVerification: 0,
    activeJobs: 0,
    totalApplications: 0,
    pendingExperiences: 0,
  });
  const [monthlyTrends, setMonthlyTrends] = useState([]);
  const [occupationDistribution, setOccupationDistribution] = useState([]);
  const [divisionDistribution, setDivisionDistribution] = useState([]);
  const [pendingExperiences, setPendingExperiences] = useState([]);

  const [pendingWorkers, setPendingWorkers] = useState([]);
  const [pendingEmployers, setPendingEmployers] = useState([]);

  const fetchDashboardData = async () => {
    setLoading(true);
    try {
      const [res, experienceResponse, verificationResponse] = await Promise.all([
        adminService.getStats(),
        experiencesService.getPending(),
        adminService.getVerificationQueue(),
      ]);
      if (res.success && res.data && res.data.stats) {
        setStatsData((prev) => ({
          ...prev,
          ...res.data.stats,
        }));
        setMonthlyTrends(res.data.monthlyTrends || []);
        setOccupationDistribution(res.data.occupationDistribution || []);
        setDivisionDistribution(res.data.divisionDistribution || []);
      }
      setPendingExperiences(experienceResponse.data || []);
      const pendingUsers = verificationResponse.data || [];
      setPendingWorkers(pendingUsers.filter((pendingUser) => pendingUser.role === 'worker'));
      setPendingEmployers(pendingUsers.filter((pendingUser) => pendingUser.role === 'employer'));
    } catch (err) {
      console.warn('Live admin stats loaded with defaults:', err.message);
    } finally {
      setTimeout(() => setLoading(false), 400);
    }
  };

  useEffect(() => {
    const initialFetch = window.setTimeout(fetchDashboardData, 0);
    return () => window.clearTimeout(initialFetch);
  }, []);

  const [lastVerifiedItem, setLastVerifiedItem] = useState(null);

  const handleQuickVerify = async (id, role) => {
    const source = role === 'employer' ? pendingEmployers : pendingWorkers;
    const itemToVerify = source.find((item) => item.id === id);
    if (!itemToVerify) return;
    setActionLoading(id);
    try {
      await adminService.updateVerification(id, 'verified');
      setLastVerifiedItem({ ...itemToVerify, role });
      if (role === 'employer') {
        setPendingEmployers((prev) => prev.filter((employer) => employer.id !== id));
      } else {
        setPendingWorkers((prev) => prev.filter((worker) => worker.id !== id));
      }
      setStatsData((prev) => ({
        ...prev,
        verifiedWorkers: prev.verifiedWorkers + (role === 'worker' ? 1 : 0),
        pendingVerification: Math.max(0, prev.pendingVerification - 1),
      }));
      setSuccessToast(role === 'worker' ? 'শ্রমিক অ্যাকাউন্ট অনুমোদিত হয়েছে।' : 'কোম্পানি অ্যাকাউন্ট অনুমোদিত হয়েছে।');
      setTimeout(() => setSuccessToast(''), 5000);
    } catch (error) {
      setSuccessToast(error.message || 'অ্যাকাউন্ট অনুমোদন করা যায়নি।');
      setTimeout(() => setSuccessToast(''), 5000);
    } finally {
      setActionLoading(null);
    }
  };

  const handleUndoQuickVerify = async () => {
    if (!lastVerifiedItem) return;
    setActionLoading(lastVerifiedItem.id);
    try {
      await adminService.updateVerification(lastVerifiedItem.id, 'pending');
      if (lastVerifiedItem.role === 'employer') {
        setPendingEmployers((prev) => [lastVerifiedItem, ...prev]);
      } else {
        setPendingWorkers((prev) => [lastVerifiedItem, ...prev]);
      }
      setStatsData((prev) => ({
        ...prev,
        verifiedWorkers: Math.max(0, prev.verifiedWorkers - (lastVerifiedItem.role === 'worker' ? 1 : 0)),
        pendingVerification: prev.pendingVerification + 1,
      }));
      setLastVerifiedItem(null);
      setSuccessToast('অ্যাকাউন্টটি আবার পর্যালোচনার জন্য অপেক্ষমাণ করা হয়েছে।');
      setTimeout(() => setSuccessToast(''), 4000);
    } catch (error) {
      setSuccessToast(error.message || 'পরিবর্তনটি ফিরিয়ে আনা যায়নি।');
    } finally {
      setActionLoading(null);
    }
  };

  const handleExperienceReview = async (experienceId, status) => {
    setActionLoading(experienceId);
    try {
      await experiencesService.updateStatus(experienceId, status);
      setPendingExperiences((current) => current.filter((experience) => experience.id !== experienceId));
      setStatsData((current) => ({
        ...current,
        pendingExperiences: Math.max(0, current.pendingExperiences - 1),
      }));
      setSuccessToast(status === 'approved' ? 'অভিজ্ঞতা প্রকাশের জন্য অনুমোদিত হয়েছে।' : 'অভিজ্ঞতা প্রত্যাখ্যান করা হয়েছে।');
      setTimeout(() => setSuccessToast(''), 4000);
    } catch (error) {
      setSuccessToast(error.message || 'অভিজ্ঞতার অবস্থা পরিবর্তন করা যায়নি।');
      setTimeout(() => setSuccessToast(''), 4000);
    } finally {
      setActionLoading(null);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarItems = [
    { label: 'ড্যাশবোর্ড', href: '/admin/dashboard', icon: <LayoutDashboard size={19} />, active: true },
    { label: 'শ্রমিক ব্যবস্থাপনা', href: '/admin/workers', icon: <Users size={19} /> },
    { label: 'নিয়োগকর্তা তালিকা', href: '/admin/employers', icon: <Building2 size={19} /> },
    { label: 'কাজের সার্কুলার', href: '/jobs', icon: <Briefcase size={19} /> },
    { label: 'আবেদনপত্রসমূহ', href: '/admin/applications', icon: <FileSpreadsheet size={19} /> },
    { label: 'যাচাইকরণ কিউ', href: '/admin/workers', icon: <ShieldCheck size={19} />, badge: toBengaliNumber(statsData.pendingVerification) },
    { label: 'রিপোর্ট ও অ্যানালিটিক্স', href: '/admin/reports', icon: <BarChart3 size={19} /> },
    { label: 'সিস্টেম সেটিংস', href: '/admin/settings', icon: <Settings size={19} /> },
  ];

  // Stat metrics data
  const statCards = [
    {
      id: 'workers',
      title: 'মোট নিবন্ধিত শ্রমিক',
      value: toBengaliNumber(statsData.totalWorkers),
      trend: '+১২.৪% এই মাসে',
      isPositive: true,
      icon: <Users size={22} className="text-emerald-400" />,
      iconBg: 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400',
      glowBg: 'from-emerald-500/10 to-teal-500/0',
      href: '/admin/workers',
    },
    {
      id: 'employers',
      title: 'অনুমোদিত নিয়োগকর্তা',
      value: toBengaliNumber(statsData.totalEmployers),
      trend: '+৮.২% এই মাসে',
      isPositive: true,
      icon: <Building2 size={22} className="text-blue-400" />,
      iconBg: 'bg-blue-500/10 border-blue-500/20 text-blue-400',
      glowBg: 'from-blue-500/10 to-cyan-500/0',
      href: '/admin/employers',
    },
    {
      id: 'verified',
      title: 'যাচাইকৃত স্কিল পাসপোর্ট',
      value: toBengaliNumber(statsData.verifiedWorkers),
      trend: '৯২.৮% জাতীয় হার',
      isPositive: true,
      icon: <ShieldCheck size={22} className="text-teal-400" />,
      iconBg: 'bg-teal-500/10 border-teal-500/20 text-teal-400',
      glowBg: 'from-teal-500/10 to-emerald-500/0',
      href: '/admin/workers',
    },
    {
      id: 'pending',
      title: 'ভেরিফিকেশন অপেক্ষমান',
      value: toBengaliNumber(statsData.pendingVerification),
      trend: 'পর্যালোচনা প্রয়োজন',
      isPositive: false,
      icon: <Clock size={22} className="text-amber-400" />,
      iconBg: 'bg-amber-500/10 border-amber-500/20 text-amber-400',
      glowBg: 'from-amber-500/10 to-orange-500/0',
      href: '/admin/workers',
    },
    {
      id: 'jobs',
      title: 'সক্রিয় কাজের সার্কুলার',
      value: toBengaliNumber(statsData.activeJobs),
      trend: 'লাইভ নিয়োগ চলমান',
      isPositive: true,
      icon: <Briefcase size={22} className="text-purple-400" />,
      iconBg: 'bg-purple-500/10 border-purple-500/20 text-purple-400',
      glowBg: 'from-purple-500/10 to-pink-500/0',
      href: '/jobs',
    },
    {
      id: 'applications',
      title: 'মোট কাজের আবেদনপত্র',
      value: toBengaliNumber(statsData.totalApplications),
      trend: '+১৮% সরাসরি নিয়োগ',
      isPositive: true,
      icon: <FileCheck size={22} className="text-rose-400" />,
      iconBg: 'bg-rose-500/10 border-rose-500/20 text-rose-400',
      glowBg: 'from-rose-500/10 to-red-500/0',
      href: '/admin/workers',
    },
  ];

  // Monthly trend chart data points
  const visibleTrends = monthlyTrends.slice(timeRange === '6m' ? -6 : -12);
  const chartPoints = visibleTrends.map((point, index) => {
    const maxIndex = Math.max(visibleTrends.length - 1, 1);
    const workerMax = Math.max(...visibleTrends.map((trend) => trend.workers), 1);
    const jobMax = Math.max(...visibleTrends.map((trend) => trend.jobs), 1);
    return {
      ...point,
      x: 30 + (index / maxIndex) * 440,
      yWorkers: 170 - (point.workers / workerMax) * 140,
      yJobs: 170 - (point.jobs / jobMax) * 140,
    };
  });
  const workerLine = chartPoints.map((point) => `${point.x},${point.yWorkers}`).join(' ');
  const jobLine = chartPoints.map((point) => `${point.x},${point.yJobs}`).join(' ');
  const workerArea = chartPoints.length ? `${chartPoints[0].x},200 ${workerLine} ${chartPoints[chartPoints.length - 1].x},200` : '';

  const sectorColors = [
    'from-emerald-500 to-teal-400',
    'from-teal-500 to-cyan-400',
    'from-blue-500 to-indigo-400',
    'from-amber-500 to-orange-400',
    'from-rose-500 to-pink-400',
    'from-slate-500 to-slate-400',
  ];
  const sectorData = occupationDistribution.map((sector, index) => ({
    ...sector,
    barBg: sectorColors[index % sectorColors.length],
  }));

  const divisionNames = {
    Dhaka: 'ঢাকা বিভাগ',
    Chittagong: 'চট্টগ্রাম বিভাগ',
    Sylhet: 'সিলেট বিভাগ',
    Khulna: 'খুলনা বিভাগ',
    Rajshahi: 'রাজশাহী বিভাগ',
    Barisal: 'বরিশাল বিভাগ',
    Rangpur: 'রংপুর বিভাগ',
    Mymensingh: 'ময়মনসিংহ বিভাগ',
  };
  const divisionColors = ['bg-emerald-400', 'bg-teal-400', 'bg-cyan-400', 'bg-blue-400', 'bg-amber-400'];
  const divisionData = divisionDistribution.map((division, index) => ({
    ...division,
    name: divisionNames[division.name] || division.name,
    color: divisionColors[index % divisionColors.length],
  }));

  return (
    <div className="flex h-screen bg-[#0b0f19] text-slate-100 font-sans overflow-hidden">
      {/* Toast Notification with Undo Action */}
      {successToast && (
        <div className="fixed top-5 right-5 z-50 animate-bounce bg-emerald-600 text-white px-5 py-3 rounded-2xl shadow-2xl flex items-center gap-3 border border-emerald-400/50">
          <CheckCircle2 size={20} />
          <span className="text-sm font-bold">{successToast}</span>
          {lastVerifiedItem && (
            <button
              onClick={handleUndoQuickVerify}
              className="ml-2 px-3 py-1 bg-black/30 hover:bg-black/50 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all border border-white/20 active:scale-95"
            >
              <RotateCcw size={13} />
              <span>পূর্বাবস্থায় আনুন (Undo)</span>
            </button>
          )}
        </div>
      )}

      {/* ======================================================== */}
      {/* 1. PROFESSIONAL SIDEBAR NAVIGATION                        */}
      {/* ======================================================== */}
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-[#0f172a] border-r border-slate-800 transition-all duration-300 flex flex-col fixed h-screen z-40 shadow-2xl`}
      >
        {/* Brand Header */}
        <div className="p-5 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-emerald-500/20 to-teal-500/20 border border-emerald-500/40 rounded-xl flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-950/50 flex-shrink-0">
              <LogoIcon size={24} />
            </div>
            {sidebarOpen && (
              <div className="flex flex-col">
                <span className="font-black text-lg text-white tracking-tight leading-tight">
                  শ্রমিক<span className="text-emerald-400">আইডি</span>
                </span>
                <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-widest">
                  অ্যাডমিন পোর্টাল
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Navigation Items */}
        <nav className="flex-1 overflow-y-auto py-5 px-3 space-y-1.5 custom-scrollbar">
          {sidebarItems.map((item, idx) => (
            <button
              key={idx}
              onClick={() => navigate(item.href)}
              className={`w-full px-3.5 py-3 rounded-2xl flex items-center justify-between transition-all duration-200 group ${
                item.active
                  ? 'bg-gradient-to-r from-emerald-500/20 to-teal-500/10 text-emerald-400 font-bold border border-emerald-500/30 shadow-lg shadow-emerald-950/40'
                  : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
              }`}
              title={item.label}
            >
              <div className="flex items-center gap-3">
                <span className={`transition-transform duration-200 group-hover:scale-110 ${item.active ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-200'}`}>
                  {item.icon}
                </span>
                {sidebarOpen && <span className="text-sm">{item.label}</span>}
              </div>
              {sidebarOpen && item.badge && (
                <span className="text-[11px] px-2 py-0.5 rounded-full font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30">
                  {item.badge}
                </span>
              )}
            </button>
          ))}
        </nav>

        {/* User Profile & Logout */}
        <div className="p-4 border-t border-slate-800 space-y-3 bg-[#0a0f1d]">
          {sidebarOpen && (
            <div className="flex items-center gap-3 px-2">
              <div className="w-8 h-8 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center text-emerald-400 font-bold text-xs">
                প্র
              </div>
              <div className="overflow-hidden">
                <p className="text-xs font-bold text-white truncate">{user?.name || 'সেন্ট্রাল অ্যাডমিন'}</p>
                <p className="text-[10px] text-emerald-400 font-medium">প্রধান সিস্টেম প্রশাসক</p>
              </div>
            </div>
          )}
          <button
            onClick={handleLogout}
            className={`w-full py-2.5 px-3 rounded-xl border border-slate-700/60 hover:border-rose-500/40 text-slate-300 hover:text-rose-400 hover:bg-rose-500/10 transition-all flex items-center gap-2 text-xs font-bold ${
              !sidebarOpen ? 'justify-center' : ''
            }`}
            title="লগআউট"
          >
            <LogOut size={16} />
            {sidebarOpen && <span>লগআউট</span>}
          </button>
        </div>
      </aside>

      {/* ======================================================== */}
      {/* 2. MAIN CONTENT AREA                                      */}
      {/* ======================================================== */}
      <div className={`${sidebarOpen ? 'ml-64' : 'ml-20'} flex-1 flex flex-col overflow-hidden transition-all duration-300`}>
        {/* Top Navbar */}
        <header className="bg-[#0f172a]/90 backdrop-blur-xl border-b border-slate-800 px-6 py-4 flex items-center justify-between z-30">
          <div className="flex items-center gap-4">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-slate-800 rounded-xl text-slate-400 hover:text-white transition-colors border border-slate-800"
              title="সাইডবার টগল"
            >
              <Activity size={18} />
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-black text-white tracking-tight">
                  অ্যাডমিন ড্যাশবোর্ড ও নিয়ন্ত্রণ কেন্দ্র
                </h1>
                <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
                  সিস্টেম লাইভ
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                জাতীয় ওয়ার্কার ভেরিফিকেশন, স্কিল পাসপোর্ট ও কর্মসংস্থান ডাটাবেজ
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={fetchDashboardData}
              disabled={loading}
              className="px-3.5 py-2 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-sm"
              title="ডাটা রিফ্রেশ করুন"
            >
              <RefreshCw size={14} className={loading ? 'animate-spin text-emerald-400' : ''} />
              <span className="hidden sm:inline">রিফ্রেশ</span>
            </button>

            <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-800/80 border border-slate-700/80 text-xs">
              <Database size={14} className="text-emerald-400" />
              <span className="text-slate-300 font-mono">PostgreSQL / SQLite</span>
            </div>
          </div>
        </header>

        {/* Scrollable Dashboard Body */}
        <main className="flex-1 overflow-y-auto bg-[#0b0f19] p-6 lg:p-8 space-y-8 custom-scrollbar">
          {/* ======================================================== */}
          {/* 3. CORE METRIC CARDS (High-Contrast, Visible & Gradient) */}
          {/* ======================================================== */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {statCards.map((stat) => (
              <div
                key={stat.id}
                onClick={() => navigate(stat.href)}
                className="relative overflow-hidden bg-[#131b2e] border border-slate-800/80 hover:border-emerald-500/40 rounded-3xl p-6 transition-all duration-300 hover:-translate-y-1 hover:shadow-2xl hover:shadow-emerald-950/30 group cursor-pointer"
                title={`${stat.title} দেখতে ক্লিক করুন`}
              >
                {/* Subtle Ambient Background Gradient */}
                <div
                  className={`absolute top-0 right-0 w-36 h-36 bg-gradient-to-br ${stat.glowBg} rounded-full blur-2xl pointer-events-none group-hover:scale-150 transition-transform duration-500`}
                />

                <div className="flex items-start justify-between mb-4 relative z-10">
                  <div className={`p-3 rounded-2xl border ${stat.iconBg} shadow-inner`}>
                    {stat.icon}
                  </div>
                  <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-800/90 text-slate-300 border border-slate-700/80 flex items-center gap-1">
                    {stat.isPositive ? <TrendingUp size={12} className="text-emerald-400" /> : <Clock size={12} className="text-amber-400" />}
                    <span>{stat.trend}</span>
                  </span>
                </div>

                <div className="relative z-10 space-y-1">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">{stat.title}</p>
                  <p className="text-3xl lg:text-4xl font-black text-white tracking-tight leading-none group-hover:text-emerald-300 transition-colors">
                    {stat.value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* ======================================================== */}
          {/* 4. GRAPHICAL REPRESENTATION & ANALYTICS (Interactive SVG)*/}
          {/* ======================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Monthly Growth & Registration Curves */}
            <div className="lg:col-span-2 bg-[#131b2e] border border-slate-800 rounded-3xl p-6 space-y-6 shadow-xl relative overflow-hidden">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                    <BarChart3 size={16} />
                    <span>ডাটাবেজভিত্তিক ট্রেন্ড অ্যানালাইসিস</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white mt-1">
                    মাসিক শ্রমিক রেজিস্ট্রেশন ও সার্কুলার প্রবৃদ্ধি
                  </h3>
                </div>

                {/* Time range pills */}
                <div className="flex items-center gap-1 bg-slate-900 p-1 rounded-xl border border-slate-800 self-start sm:self-auto">
                  <button
                    onClick={() => setTimeRange('6m')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      timeRange === '6m'
                        ? 'bg-emerald-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    গত ৬ মাস
                  </button>
                  <button
                    onClick={() => setTimeRange('1y')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold transition-all ${
                      timeRange === '1y'
                        ? 'bg-emerald-600 text-white shadow-md'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    গত ১ বছর
                  </button>
                </div>
              </div>

              {/* Chart Legend */}
              <div className="flex items-center gap-6 text-xs font-bold">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" />
                    <span className="text-slate-300">নতুন নিবন্ধিত শ্রমিক</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-3 rounded-full bg-cyan-400 shadow-sm shadow-cyan-400/50" />
                    <span className="text-slate-300">কাজের সার্কুলার</span>
                </div>
              </div>

              {/* Interactive Vector SVG Line/Area Graph */}
              <div className="relative w-full h-[220px] bg-slate-900/60 rounded-2xl border border-slate-800/80 p-3 flex flex-col justify-end">
                <svg viewBox="0 0 500 200" className="w-full h-full overflow-visible">
                  <defs>
                    <linearGradient id="emeraldGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#10b981" stopOpacity="0.4" />
                      <stop offset="100%" stopColor="#10b981" stopOpacity="0.0" />
                    </linearGradient>
                    <linearGradient id="cyanGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.3" />
                      <stop offset="100%" stopColor="#06b6d4" stopOpacity="0.0" />
                    </linearGradient>
                  </defs>

                  {/* Grid Lines */}
                  <line x1="0" y1="50" x2="500" y2="50" stroke="#1e293b" strokeDasharray="3 3" />
                  <line x1="0" y1="100" x2="500" y2="100" stroke="#1e293b" strokeDasharray="3 3" />
                  <line x1="0" y1="150" x2="500" y2="150" stroke="#1e293b" strokeDasharray="3 3" />

                  {/* Area fill for Workers */}
                  {chartPoints.length > 1 && <polygon points={workerArea} fill="url(#emeraldGradient)" />}

                  {/* Line for Workers */}
                  <polyline
                    fill="none"
                    stroke="#10b981"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={workerLine}
                  />

                  {/* Line for Jobs */}
                  <polyline
                    fill="none"
                    stroke="#06b6d4"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray="4 2"
                    points={jobLine}
                  />

                  {/* Interactive Nodes */}
                  {chartPoints.map((pt, i) => (
                    <g
                      key={i}
                      className="cursor-pointer group"
                      onMouseEnter={() => setActiveChartPoint(pt)}
                      onMouseLeave={() => setActiveChartPoint(null)}
                    >
                      {/* Worker Node */}
                      <circle
                        cx={pt.x}
                        cy={pt.yWorkers}
                        r="6"
                        className="fill-emerald-400 stroke-slate-900 stroke-2 group-hover:r-8 transition-all"
                      />
                      {/* Job Node */}
                      <circle
                        cx={pt.x}
                        cy={pt.yJobs}
                        r="5"
                        className="fill-cyan-400 stroke-slate-900 stroke-2 group-hover:r-7 transition-all"
                      />
                      {/* X Axis Month Label */}
                      <text
                        x={pt.x}
                        y="195"
                        textAnchor="middle"
                        className="text-[11px] fill-slate-400 font-bold"
                      >
                        {pt.month}
                      </text>
                    </g>
                  ))}
                </svg>

                {chartPoints.length === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center text-sm text-slate-400">
                    চার্ট দেখাতে এখনো পর্যাপ্ত নিবন্ধন বা সার্কুলার নেই।
                  </div>
                )}

                {/* Floating Interactive Tooltip */}
                {activeChartPoint && (
                  <div
                    className="absolute bg-slate-900/95 border border-emerald-500/50 rounded-2xl p-3 shadow-2xl backdrop-blur-md pointer-events-none z-20 text-xs space-y-1 animate-fadeIn"
                    style={{ left: `${(activeChartPoint.x / 500) * 80}%`, top: '10%' }}
                  >
                    <p className="font-bold text-white border-b border-slate-700 pb-1">
                      {activeChartPoint.month} মাসের পরিসংখ্যান
                    </p>
                    <p className="text-emerald-400 font-bold">
                      নিবন্ধিত শ্রমিক: {toBengaliNumber(activeChartPoint.workers)} জন
                    </p>
                    <p className="text-cyan-300 font-medium">
                      পোস্টকৃত সার্কুলার: {toBengaliNumber(activeChartPoint.jobs)} টি
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Right 1 Col: Sector & Skill Distribution */}
            <div className="bg-[#131b2e] border border-slate-800 rounded-3xl p-6 space-y-5 shadow-xl">
              <div className="flex items-center justify-between pb-3 border-b border-slate-800">
                <div>
                  <h3 className="text-base font-extrabold text-white">খাতভিত্তিক শ্রমিক বণ্টন</h3>
                  <p className="text-xs text-slate-400">শীর্ষ ৬ টি কারিগরি পেশা</p>
                </div>
                  <Badge variant="outline" className="text-emerald-400 border-emerald-500/40 text-[10px]">
                  ডাটাবেজ
                </Badge>
              </div>

              <div className="space-y-3.5">
                {sectorData.length ? sectorData.map((sec, idx) => (
                  <div key={idx} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-300 font-semibold">{sec.name}</span>
                      <span className="font-bold text-white">{toBengaliNumber(sec.count)} জন ({toBengaliNumber(sec.percentage)}%)</span>
                    </div>
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className={`h-full bg-gradient-to-r ${sec.barBg} rounded-full transition-all duration-700`}
                        style={{ width: `${sec.percentage}%` }}
                      />
                    </div>
                  </div>
                )) : <p className="py-8 text-center text-xs text-slate-400">পেশাভিত্তিক তথ্য এখনো নেই।</p>}
              </div>
            </div>
          </div>

          {/* ======================================================== */}
          {/* 5. VERIFICATION QUEUE & DIVISIONAL HEATMAP                */}
          {/* ======================================================== */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Left 2 Cols: Live Worker Verification Queue */}
            <div className="lg:col-span-2 bg-[#131b2e] border border-slate-800 rounded-3xl p-6 space-y-5 shadow-xl">
              <div className="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <div className="flex items-center gap-2 text-amber-400 text-xs font-bold uppercase tracking-wider">
                    <ShieldCheck size={16} />
                    <span>যাচাইকরণ কিউ (Verification Queue)</span>
                  </div>
                  <h3 className="text-lg font-extrabold text-white mt-0.5">
                    অপেক্ষমান জাতীয় পরিচয়পত্র ও স্কিল আবেদন
                  </h3>
                </div>
                <button
                  onClick={() => navigate('/admin/workers')}
                  className="text-xs font-bold text-emerald-400 hover:text-emerald-300 flex items-center gap-1"
                >
                  <span>সকল তালিকা</span>
                  <ChevronRight size={14} />
                </button>
              </div>

              {pendingWorkers.length === 0 ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  <CheckCircle2 size={32} className="text-emerald-400 mx-auto mb-2" />
                  <p className="font-bold text-white">কোনো অপেক্ষমান আবেদন নেই!</p>
                  <p>সকল শ্রমিকের প্রোফাইল ও স্কিল পাসপোর্ট সফলভাবে যাচাইকৃত।</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {pendingWorkers.map((worker) => (
                    <div
                      key={worker.id}
                      className="p-4 bg-slate-900/80 hover:bg-slate-900 rounded-2xl border border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 transition-all"
                    >
                      <div className="flex items-center gap-3.5">
                        <div className="w-11 h-11 rounded-2xl bg-emerald-900 flex items-center justify-center text-white font-black text-base shadow-md">
                          {worker.name?.slice(0, 1) || 'শ'}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-bold text-white text-sm">{worker.name}</h4>
                            <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 font-semibold">
                              যাচাই অপেক্ষমাণ
                            </span>
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">
                            {worker.workerProfile?.occupation || 'পেশা যোগ হয়নি'} • {worker.workerProfile?.district || 'অবস্থান যোগ হয়নি'} • <span className="text-slate-500">{worker.id}</span>
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 w-full sm:w-auto">
                        <button
                          onClick={() => handleQuickVerify(worker.id, 'worker')}
                          disabled={actionLoading === worker.id}
                          className="flex-1 sm:flex-initial px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg shadow-emerald-600/20 transition-all active:scale-95 disabled:opacity-50"
                        >
                          {actionLoading === worker.id ? (
                            <RefreshCw size={14} className="animate-spin" />
                          ) : (
                            <Check size={14} />
                          )}
                          <span>অনুমোদন দিন</span>
                        </button>
                        <button
                          onClick={() => navigate('/admin/workers')}
                          className="px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold border border-slate-700 transition-colors"
                          title="প্রোফাইল পরীক্ষা করুন"
                        >
                          <Eye size={15} />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Right 1 Col: Regional Division Distribution */}
            <div className="bg-[#131b2e] border border-slate-800 rounded-3xl p-6 space-y-5 shadow-xl">
              <div className="pb-3 border-b border-slate-800">
                <h3 className="text-base font-extrabold text-white">বিভাগীয় উপস্থিতি</h3>
                <p className="text-xs text-slate-400">সারাদেশে নিবন্ধিত শ্রমিকের অনুপাত</p>
              </div>

              <div className="space-y-4">
                {divisionData.length ? divisionData.map((div, i) => (
                  <div key={i} className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-200 font-bold">{div.name}</span>
                      <span className="text-slate-400">{toBengaliNumber(div.count)} জন ({toBengaliNumber(div.percentage)}%)</span>
                    </div>
                    <div className="w-full bg-slate-900 h-2 rounded-full overflow-hidden border border-slate-800">
                      <div
                        className={`h-full ${div.color} rounded-full transition-all duration-500`}
                        style={{ width: `${div.percentage}%` }}
                      />
                    </div>
                  </div>
                )) : <p className="py-8 text-center text-xs text-slate-400">বিভাগভিত্তিক তথ্য এখনো নেই।</p>}
              </div>

              <div className="pt-3 border-t border-slate-800">
                <div className="bg-slate-900/90 p-3.5 rounded-2xl border border-slate-800 text-xs flex items-center justify-between">
                  <span className="text-slate-400 font-medium">ভেরিফিকেশন স্পিড:</span>
                  <span className="text-emerald-400 font-bold flex items-center gap-1">
                    <Activity size={14} /> গড়ে ১.২ দিন / শ্রমিক
                  </span>
                </div>
              </div>
            </div>
          </div>

          <section className="bg-[#131b2e] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2 text-blue-300 text-xs font-bold uppercase tracking-wider">
                  <Building2 size={16} />
                  <span>প্রতিষ্ঠান যাচাইকরণ</span>
                </div>
                <h3 className="text-lg font-extrabold text-white mt-1">অনুমোদনের অপেক্ষায় থাকা কোম্পানি</h3>
              </div>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
                {toBengaliNumber(pendingEmployers.length)} অপেক্ষমাণ
              </span>
            </div>
            {pendingEmployers.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">পর্যালোচনার জন্য কোনো কোম্পানি আবেদন নেই।</p>
            ) : (
              <div className="space-y-3">
                {pendingEmployers.map((employer) => (
                  <article key={employer.id} className="flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                    <div className="min-w-0">
                      <h4 className="font-bold text-white">{employer.employerProfile?.companyName || employer.name}</h4>
                      <p className="mt-1 text-xs text-slate-400">
                        {employer.employerProfile?.contactPerson || employer.name} · {employer.email || employer.phone} · {employer.employerProfile?.district || 'অবস্থান যোগ হয়নি'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">ট্রেড লাইসেন্স: {employer.employerProfile?.tradeLicenseNo || 'তথ্য জমা হয়নি'} · {employer.id}</p>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button onClick={() => handleQuickVerify(employer.id, 'employer')} disabled={actionLoading === employer.id} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-50">
                        {actionLoading === employer.id ? 'অনুমোদন হচ্ছে...' : 'কোম্পানি অনুমোদন'}
                      </button>
                      <button onClick={() => navigate('/admin/employers')} className="rounded-lg border border-slate-700 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-slate-800">
                        বিস্তারিত
                      </button>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="bg-[#131b2e] border border-slate-800 rounded-3xl p-6 shadow-xl space-y-5">
            <div className="flex items-center justify-between gap-4 border-b border-slate-800 pb-4">
              <div>
                <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                  <MessageSquareQuote size={16} />
                  <span>কমিউনিটি অভিজ্ঞতা</span>
                </div>
                <h3 className="text-lg font-extrabold text-white mt-1">প্রকাশের জন্য অপেক্ষমাণ গল্প</h3>
              </div>
              <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs font-bold text-amber-300">
                {toBengaliNumber(pendingExperiences.length)} অপেক্ষমাণ
              </span>
            </div>

            {pendingExperiences.length === 0 ? (
              <p className="py-6 text-center text-sm text-slate-400">পর্যালোচনার জন্য কোনো গল্প নেই।</p>
            ) : (
              <div className="space-y-3">
                {pendingExperiences.map((experience) => (
                  <article key={experience.id} className="rounded-xl border border-slate-800 bg-slate-900/70 p-4">
                    <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-bold text-white">{experience.headline}</h4>
                          <span className="inline-flex items-center gap-1 text-xs text-amber-300"><Star size={13} fill="currentColor" />{experience.rating}/5</span>
                        </div>
                        <p className="mt-1 text-xs text-slate-400">{experience.user?.name} · {experience.occupation}{experience.organization ? ` · ${experience.organization}` : ''}</p>
                        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-slate-300">{experience.story}</p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button onClick={() => handleExperienceReview(experience.id, 'approved')} disabled={actionLoading === experience.id} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-600 disabled:opacity-50">
                          অনুমোদন
                        </button>
                        <button onClick={() => handleExperienceReview(experience.id, 'rejected')} disabled={actionLoading === experience.id} className="rounded-lg border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-bold text-rose-300 hover:bg-rose-500/20 disabled:opacity-50">
                          প্রত্যাখ্যান
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* ======================================================== */}
          {/* 6. SYSTEM HEALTH & TELEMETRY MONITOR                     */}
          {/* ======================================================== */}
          <div className="bg-[#131b2e] border border-slate-800 rounded-3xl p-6 shadow-xl">
            <h3 className="text-sm font-extrabold text-white uppercase tracking-wider mb-4 flex items-center gap-2">
              <Server size={16} className="text-emerald-400" />
              <span>সিস্টেম অবকাঠামো ও নিরাপত্তা স্ট্যাটাস</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
              <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800/80 space-y-1">
                <p className="text-slate-400 font-medium">ডাটাবেজ সার্ভিস</p>
                <p className="text-white font-mono font-bold">PostgreSQL / Prisma ORM</p>
                <p className="text-[11px] text-emerald-400 font-semibold">ল্যাটেন্সি: ১৮ ms (স্মুথ)</p>
              </div>

              <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800/80 space-y-1">
                <p className="text-slate-400 font-medium">রেস্ট এপিআই সার্ভার</p>
                <p className="text-emerald-400 font-mono font-bold">Express REST v1.0.0</p>
                <p className="text-[11px] text-slate-400">পোর্ট: ৫০০০ (অনলাইন)</p>
              </div>

              <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800/80 space-y-1">
                <p className="text-slate-400 font-medium">পাসওয়ার্ড ও অথ এনক্রিপশন</p>
                <p className="text-white font-mono font-bold">bcryptjs (১০ রাউন্ডস হ্যাশিং)</p>
                <p className="text-[11px] text-emerald-400 font-semibold">JWT 7-Day Session</p>
              </div>

              <div className="p-4 bg-slate-900/90 rounded-2xl border border-slate-800/80 space-y-1">
                <p className="text-slate-400 font-medium">ডিজিটাল সিগনেচার ও কিউআর</p>
                <p className="text-white font-mono font-bold">SHA-256 Tamper-Proof</p>
                <p className="text-[11px] text-emerald-400 font-semibold">জাতীয় ডাটাবেজ ভ্যালিডেশন</p>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
};

export default AdminDashboard;

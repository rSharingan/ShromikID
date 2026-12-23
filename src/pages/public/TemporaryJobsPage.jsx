import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { MapPin, Phone, RefreshCw } from 'lucide-react';
import PublicLayout from '../../components/layouts/PublicLayout';
import RegistrationLocation from '../../components/common/RegistrationLocation';
import { parseLocation } from '../../utils/location';
import OtpVerificationModal from '../../components/common/OtpVerificationModal';
import { useAuth } from '../../contexts/AuthContext';
import { apiRequest } from '../../services/api';
import { toAsciiNumber, toBengaliNumber } from '../../utils/formatters';

const endpoint = '/temporary-jobs';
const units = { hour: 'ঘণ্টা', day: 'দিন', week: 'সপ্তাহ', month: 'মাস' };
const rates = { total: 'মোট', hour: 'প্রতি ঘণ্টা', day: 'প্রতিদিন', month: 'প্রতি মাস' };
const primary = 'inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-800 px-4 py-3 font-medium text-white hover:bg-emerald-900 hover:text-white disabled:opacity-60';
const field = 'block w-full min-w-0 rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-base text-slate-900';
const today = () => new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Dhaka' });
const ownerKey = id => 'temporary-job-' + id;

function PostForm({ categories, onPosted }) {
  const [point, setPoint] = useState('');
  const [urgent, setUrgent] = useState(true);
  const [draft, setDraft] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  function prepare(event) {
    event.preventDefault();
    const values = Object.fromEntries(new FormData(event.currentTarget));
    const coords = parseLocation(point);
    if (!coords) return setError('কাজের স্থানের সঠিক ম্যাপ লোকেশন দিন।');
    const phone = toAsciiNumber(values.phone).replace(/[\s()-]/g, '');
    if (!/^(?:\+?88)?01[3-9]\d{8}$/.test(phone)) return setError('সঠিক মোবাইল নম্বর দিন।');
    if (![values.district, values.address, values.description].every(text => text.trim())) {
      return setError('জেলা, ঠিকানা ও কাজের বিবরণ দিন।');
    }
    setError('');
    setDraft({ ...values, ...coords, phone, urgent, duration: Number(values.duration), pay: Number(values.pay) });
  }

  async function publish({ otp }) {
    setSaving(true);
    try {
      const { job, closeKey } = await apiRequest(endpoint, {
        method: 'POST', body: JSON.stringify({ ...draft, otp }),
      });
      localStorage.setItem(ownerKey(job.id), closeKey);
      onPosted();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <form onSubmit={prepare} className="mx-auto max-w-2xl space-y-5 rounded-2xl border bg-white p-5 sm:p-8 [&_label]:block [&_label]:space-y-1">
        <h2 className="text-2xl">কর্মী চেয়ে বিজ্ঞপ্তি দিন</h2>
        <label>কাজের ধরন
          <select name="trade" className={field} required defaultValue="">
            <option value="" disabled>পেশা বাছুন</option>
            {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
          </select>
        </label>
        <label>কী কাজ করতে হবে?
          <textarea name="description" required rows={3} maxLength={1200} className={field} placeholder="যেমন, রান্নাঘরের ফ্রিজ ঠান্ডা হচ্ছে না" />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>কখন শুরু?
            <select className={field} value={urgent ? 'now' : 'later'} onChange={e => setUrgent(e.target.value === 'now')}>
              <option value="now">জরুরি · এখনই</option>
              <option value="later">নির্দিষ্ট তারিখে</option>
            </select>
          </label>
          {!urgent && <label>শুরুর তারিখ<input className={field} type="date" name="startDate" required min={today()} /></label>}
        </div>
        <div className="grid grid-cols-2 gap-3">
          <label>কাজের সময়কাল<input className={field} type="number" name="duration" required defaultValue="1" min="1" max="365" /></label>
          <label>সময়ের একক<select name="durationUnit" className={field}>{Object.entries(units).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
          <label>মজুরি (৳)<input className={field} type="number" name="pay" required min="1" max="100000000" placeholder="১৫০০" /></label>
          <label>মজুরির হিসাব<select name="payUnit" className={field}>{Object.entries(rates).map(([id, label]) => <option key={id} value={id}>{label}</option>)}</select></label>
        </div>
        <label>জেলা (সবার জন্য দৃশ্যমান)<input className={field} name="district" maxLength={60} required placeholder="ঢাকা" /></label>
        <label>বাসার ঠিকানা<input className={field} name="address" maxLength={300} required placeholder="এলাকা, রাস্তা ও বাসার নম্বর" /></label>
        <RegistrationLocation worksite value={point} onChange={setPoint} />
        <label>যোগাযোগের মোবাইল নম্বর<input className={field} name="phone" type="tel" required placeholder="01XXXXXXXXX" /></label>
        <p className="rounded-lg bg-emerald-50 p-3 text-sm">শুধু সংশ্লিষ্ট পেশা বা দক্ষতার অনুমোদিত কর্মীরা বিবরণ, ঠিকানা, ম্যাপ ও নম্বর দেখতে পারবেন। বিজ্ঞপ্তি {urgent ? '২৪ ঘণ্টা' : 'কাজ শুরুর দিনের শেষ'} পর্যন্ত থাকবে। কর্মী পেলে এই ব্রাউজার থেকেই বিজ্ঞপ্তি বন্ধ করুন।</p>
        {error && <p role="alert" className="text-red-700">{error}</p>}
        <button disabled={saving || !!draft} className={primary}>{saving ? 'প্রকাশ হচ্ছে…' : 'মোবাইল যাচাই করে প্রকাশ করুন'}</button>
      </form>
      {draft && <OtpVerificationModal isOpen phone={draft.phone} purpose="TEMPORARY_JOB" onVerified={publish} onClose={() => setDraft(null)} />}
    </>
  );
}

function Job({ job, category, worker, onClosed }) {
  const [details, setDetails] = useState(null);
  const [expanded, setExpanded] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const closeKey = localStorage.getItem(ownerKey(job.id));

  async function act(close) {
    if (close && !window.confirm('বিজ্ঞপ্তি বন্ধ করবেন?')) return;
    setError('');
    setBusy(true);
    try {
      if (close) {
        await apiRequest(endpoint + '/' + job.id, { method: 'DELETE', body: JSON.stringify({ closeKey }) });
        localStorage.removeItem(ownerKey(job.id));
        onClosed();
      } else {
        const result = await apiRequest(endpoint + '/' + job.id + '/details');
        setDetails(result.data);
        setExpanded(true);
      }
    } catch (err) {
      setError(err.message);
      setExpanded(true);
    } finally {
      setBusy(false);
    }
  }

  function handleCardClick(event) {
    if (busy) return;
    // Ignore clicks on inner buttons, links, or interactive controls
    if (event.target.closest('button, a, input, select, textarea')) return;
    if (worker && category.matched) {
      if (details && expanded) {
        setExpanded(false);
      } else if (details) {
        setExpanded(true);
      } else {
        act(false);
      }
      return;
    }
    setExpanded((prev) => !prev);
  }

  return (
    <article
      onClick={handleCardClick}
      className="cursor-pointer space-y-4 rounded-xl border border-slate-200 bg-white p-5 transition-colors hover:border-emerald-300 hover:bg-slate-50/40"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-xl font-semibold text-slate-900">{category.label}</h2>
          {worker && category.matched && (
            <span className="rounded-md bg-emerald-100 px-2 py-0.5 text-xs font-semibold text-emerald-800">
              আপনার পেশার সাথে মিলেছে
            </span>
          )}
        </div>
        <span className={job.urgent ? 'font-semibold text-red-700' : 'text-slate-700'}>
          {job.urgent ? 'জরুরি · এখনই' : 'শুরু ' + toBengaliNumber(job.startDate)}
        </span>
      </div>
      <div className="flex flex-wrap gap-x-6 gap-y-2 text-slate-700">
        <span className="flex items-center gap-1"><MapPin size={16} />{job.district}</span>
        <span>সময়কাল {toBengaliNumber(job.duration)} {units[job.durationUnit]}</span>
        <strong className="text-emerald-800">{rates[job.payUnit]} ৳{job.pay.toLocaleString('bn-BD')}</strong>
      </div>

      {expanded && details && category.matched && (
        <div className="space-y-3 border-t border-slate-200 pt-4">
          <p className="whitespace-pre-wrap break-words text-slate-800">{details.description}</p>
          <p className="break-words text-sm text-slate-600">{details.address}</p>
          <div className="flex flex-wrap gap-3">
            <a className={primary} href={'tel:' + details.phone}><Phone size={16} />{toBengaliNumber(details.phone)}</a>
            <a className="self-center text-emerald-800 underline" target="_blank" rel="noreferrer"
              href={`https://www.google.com/maps/dir/?api=1&destination=${details.latitude},${details.longitude}`}>ম্যাপে পথ ও দূরত্ব দেখুন</a>
          </div>
        </div>
      )}

      {expanded && !category.matched && (
        <div className="space-y-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-slate-800">
          {worker ? (
            <p>
              এই কাজের বিবরণ, ঠিকানা ও মোবাইল নম্বর শুধু সংশ্লিষ্ট পেশা বা দক্ষতার অনুমোদিত কর্মীরা দেখতে পারবেন।
            </p>
          ) : (
            <>
              <p>
                কাজের পূর্ণ বিবরণ, ঠিকানা ও যোগাযোগের নম্বর দেখতে অনুগ্রহ করে <strong>শ্রমিক (Worker)</strong> হিসেবে লগইন অথবা নিবন্ধন করুন।
              </p>
              <div className="flex flex-wrap gap-3">
                <Link className={primary + ' py-2 text-sm'} to="/login">কর্মী হিসেবে লগইন করুন</Link>
                <Link className="inline-flex items-center justify-center rounded-lg border border-emerald-800 bg-white px-4 py-2 text-sm font-medium text-emerald-800 hover:bg-emerald-50" to="/register/worker">
                  কর্মী নিবন্ধন করুন
                </Link>
              </div>
            </>
          )}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-4">
          {worker && category.matched ? (
            <button
              type="button"
              className="font-semibold text-emerald-800 hover:underline"
              disabled={busy}
              onClick={() => (details ? setExpanded((prev) => !prev) : act(false))}
            >
              {busy ? 'লোড হচ্ছে…' : expanded && details ? 'বিবরণ লুকান' : 'বিবরণ ও যোগাযোগ দেখুন'}
            </button>
          ) : worker ? (
            <button
              type="button"
              className="text-sm font-medium text-slate-600 hover:text-emerald-800 hover:underline"
              onClick={() => setExpanded((prev) => !prev)}
            >
              {expanded ? 'তথ্য লুকান' : 'শুধু সংশ্লিষ্ট দক্ষতার কর্মীদের জন্য · বিস্তারিত'}
            </button>
          ) : (
            <button
              type="button"
              className="text-sm font-semibold text-emerald-800 hover:underline"
              onClick={() => setExpanded((prev) => !prev)}
            >
              {expanded ? 'লুকান' : 'বিবরণ দেখতে ক্লিক করুন (কর্মী লগইন প্রয়োজন)'}
            </button>
          )}
        </div>
        {closeKey && (
          <button type="button" disabled={busy} className="text-sm font-semibold text-red-700 hover:underline" onClick={() => act(true)}>
            আমার বিজ্ঞপ্তি বন্ধ করুন
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </article>
  );
}

export default function TemporaryJobsPage() {
  const { user } = useAuth();
  const worker = user?.role === 'worker';
  const [params, setParams] = useSearchParams();
  const posting = params.has('post');
  const [feed, setFeed] = useState(null);
  const [revision, setRevision] = useState(0);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [trade, setTrade] = useState('');
  const [urgent, setUrgent] = useState(false);
  const [matched, setMatched] = useState(false);
  const refresh = () => setRevision(n => n + 1);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const response = await apiRequest(endpoint + (worker ? '/worker' : ''));
        if (active) { setFeed(response); setError(''); }
      } catch (err) {
        if (active) setError(err.message);
      }
    }
    load();
    const timer = posting ? null : setInterval(load, 30000);
    return () => { active = false; clearInterval(timer); };
  }, [worker, user?.id, revision, posting]);

  const categories = feed?.categories || [];
  const categoryFor = job => categories.find(c => c.id === job.trade);
  const jobs = (feed?.data || []).filter(job => (!trade || job.trade === trade) &&
    (!urgent || job.urgent) && (!worker || !matched || categoryFor(job).matched))
    .sort((a, b) => Number(categoryFor(b).matched) - Number(categoryFor(a).matched));

  return (
    <PublicLayout>
      <div className="min-h-screen bg-slate-50">
        <div className="mx-auto max-w-4xl space-y-5 px-4 py-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl">জরুরি ও অস্থায়ী কাজ</h1>
            <button className={primary} onClick={() => { setParams(posting ? {} : { post: '1' }); setNotice(''); }}>{posting ? 'তালিকায় ফিরুন' : 'কর্মী চাই · বিজ্ঞপ্তি দিন'}</button>
          </div>
          {notice && <p role="status" className="text-emerald-800">{notice}</p>}
          {error && <p role="alert">{error} <button className="underline" onClick={refresh}>আবার চেষ্টা করুন</button></p>}
          {!feed && !error && <p>তালিকা আসছে…</p>}
          {feed && (posting ? <PostForm categories={categories} onPosted={() => {
            setNotice('বিজ্ঞপ্তি প্রকাশিত হয়েছে। কর্মী পেলে এই ব্রাউজার থেকে বিজ্ঞপ্তি বন্ধ করুন।');
            setTrade(''); setUrgent(false); setMatched(false); setParams({});
          }} /> : (
            <>
              <div className="flex flex-wrap items-center gap-4">
                <select className={field + ' max-w-xs'} aria-label="পেশা" value={trade} onChange={e => setTrade(e.target.value)}>
                  <option value="">সব পেশা</option>
                  {categories.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}
                </select>
                <label><input type="checkbox" checked={urgent} onChange={e => setUrgent(e.target.checked)} /> শুধু জরুরি</label>
                {worker && <label><input type="checkbox" checked={matched} onChange={e => setMatched(e.target.checked)} /> আমার দক্ষতার কাজ</label>}
                <button className="flex items-center gap-2 text-emerald-800" onClick={refresh}><RefreshCw size={16} /> রিফ্রেশ</button>
              </div>
              {!jobs.length && <p className="rounded-xl border bg-white p-8 text-center">এখন কোনো কাজ পাওয়া যায়নি</p>}
              {jobs.map(job => <Job key={job.id} job={job} category={categoryFor(job)} worker={worker} onClosed={() => { setNotice('বিজ্ঞপ্তি বন্ধ হয়েছে।'); refresh(); }} />)}
            </>
          ))}
        </div>
      </div>
    </PublicLayout>
  );
}

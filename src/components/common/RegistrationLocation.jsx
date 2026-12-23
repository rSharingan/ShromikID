import { useState } from 'react';
import { parseLocation } from '../../utils/location';

export default function RegistrationLocation({ value, onChange, error, company, worksite = false }) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState('');
  const point = parseLocation(value);

  function locate() {
    const failed = () => {
      setPending(false);
      setMessage('অবস্থান পাওয়া যায়নি। ম্যাপ থেকে স্থানাঙ্ক কপি করে নিচে দিন।');
    };
    if (!navigator.geolocation) return failed();
    setMessage('');
    setPending(true);
    navigator.geolocation.getCurrentPosition(({ coords }) => {
      onChange(`${coords.latitude}, ${coords.longitude}`);
      setPending(false);
    }, failed, { enableHighAccuracy: true, timeout: 12000 });
  }

  return (
    <div className="space-y-2 rounded-xl border border-slate-200 p-4 text-sm">
      <label htmlFor="map-location" className="font-semibold">
        {worksite ? 'কাজের স্থানের' : company ? 'কোম্পানির অফিসের' : 'আপনার'} ম্যাপ লোকেশন *
      </label>
      <p className="text-xs text-slate-600">
        {company && 'অফিসে থাকলে বর্তমান অবস্থান ব্যবহার করুন। '}
        ম্যাপ থেকে অক্ষাংশ ও দ্রাঘিমাংশ কপি করেও দিতে পারেন। {worksite ? 'কাজের স্থানে থাকলে বর্তমান অবস্থান ব্যবহার করুন।' : 'এই অবস্থান আপনার অ্যাকাউন্টে সংরক্ষিত হবে।'}
      </p>
      <button type="button" disabled={pending} onClick={locate}
        className="rounded-lg bg-emerald-700 px-3 py-2 text-white disabled:opacity-60">
        {pending ? 'অবস্থান খোঁজা হচ্ছে…' : 'বর্তমান অবস্থান ব্যবহার করুন'}
      </button>
      <input id="map-location" required disabled={pending} value={value}
        placeholder="23.8103, 90.4125" className="w-full rounded-lg border border-slate-300 p-3"
        onChange={event => { setMessage(''); onChange(event.target.value); }} />
      <p role="status" className="text-xs text-red-600">{message || error}</p>
      <a className="font-semibold text-emerald-700 underline" target="_blank" rel="noreferrer"
        href={point ? 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(value.trim()) : 'https://www.google.com/maps/'}>
        {point ? 'Google Maps-এ অবস্থান যাচাই করুন' : 'Google Maps খুলুন'}
      </a>
    </div>
  );
}

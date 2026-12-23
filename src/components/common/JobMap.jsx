import { Map } from 'lucide-react';

export default function JobMap({ job }) {
  const parts = [job.address || job.location, job.upazila, job.district, job.division]
    .filter(Boolean)
    .flatMap(value => value.split(','))
    .map(part => part.trim())
    .filter(Boolean);
  const address = [...new Set(parts)].join(', ');
  if (!address) return <p className="text-sm text-slate-600">কাজের স্থান উল্লেখ করা হয়নি।</p>;

  const params = new URLSearchParams({ api: '1', destination: `${address}, Bangladesh` });
  return (
    <section className="space-y-2 rounded-xl bg-emerald-50 p-3 text-sm text-slate-800">
      <p className="font-semibold">{address}</p>
      <a href={`https://www.google.com/maps/dir/?${params}`}
        target="_blank" rel="noopener noreferrer"
        className="flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-3 py-2.5 font-semibold text-white hover:bg-emerald-800">
        <Map size={18} aria-hidden="true" /> Google Maps-এ দূরত্ব ও পথ দেখুন
      </a>
      <p className="text-xs leading-relaxed text-slate-600">
        ম্যাপে আপনার বর্তমান অবস্থান থেকে দূরত্ব দেখুন বা শুরুর স্থান লিখুন।
        {!job.address && !job.upazila && (!job.location || job.location === job.district)
          && ' শুধু এলাকার নাম দেওয়া আছে। কাজের সঠিক ঠিকানা নিশ্চিত করে নিন।'}
      </p>
    </section>
  );
}

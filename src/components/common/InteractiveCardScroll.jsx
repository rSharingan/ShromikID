import { passportExamples } from '../../data/passportExamples';
import { useState, useRef, useEffect, useEffectEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Star,
  ShieldCheck,
  CheckCircle2,
  MapPin,

  Eye,
  Play,
  Pause,
} from 'lucide-react';
import Button from './Button';

const PassportCard = ({ worker, isActive, isExpanded, onToggleExpand }) => {
  return (
    <div className={`relative w-[min(320px,85vw)] sm:w-[360px] flex-shrink-0 rounded-2xl border p-6 text-white ${
      isActive ? 'border-emerald-300 bg-[#104739]' : 'border-slate-600 bg-slate-800'
    }`}>
      {/* Card Header */}
      <div className="flex items-start justify-between mb-5 relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-2xl bg-white/10 border border-white/20 flex items-center justify-center text-white font-semibold text-xl ">
            {worker.initials}
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <h3 className="font-semibold text-lg text-white leading-tight">{worker.name}</h3>
              <ShieldCheck size={16} className="text-emerald-400 flex-shrink-0" />
            </div>
            <p className="text-xs text-emerald-300/90 font-medium mt-0.5">{worker.occupation}</p>
          </div>
        </div>

        {/* Interactive Expand "+" Button (Abron Signature Motion) */}
        <button
          onClick={(e) => {
            e.stopPropagation();
            onToggleExpand(worker.id);
          }}
          className={`w-9 h-9 rounded-full flex items-center justify-center transition-colors duration-150 ${
            isExpanded
              ? 'bg-rose-500 text-white rotate-45'
              : 'bg-white/15 hover:bg-white/25 text-white shadow-sm border border-white/20'
          }`}
          title={isExpanded ? 'সংক্ষেপ করুন' : 'বিস্তারিত দেখুন'}
        >
          <Plus size={18} className="transition-transform" />
        </button>
      </div>

      {/* Card Body / Main Metrics */}
      <div className="space-y-3.5 relative z-10 mb-5">
        <div className="flex items-center justify-between text-xs text-slate-300 bg-black/20 p-3 rounded-2xl border border-white/10 backdrop-blur-sm">
          <div className="flex items-center gap-1.5">
            <MapPin size={14} className="text-emerald-400" />
            <span>{worker.location}</span>
          </div>
          <div className="flex items-center gap-1.5 font-semibold text-amber-300">
            <Star size={14} className="fill-amber-400 text-amber-400" />
            <span>{worker.rating}</span>
            <span className="text-slate-400 font-normal">({worker.reviews})</span>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 text-center text-xs">
          <div className="bg-white/5 border border-white/10 p-2.5 rounded-2xl">
            <p className="text-xs text-slate-400 mb-0.5 font-medium">অভিজ্ঞতা</p>
            <p className="font-semibold text-white text-sm">{worker.experience}</p>
          </div>
          <div className="bg-white/5 border border-white/10 p-2.5 rounded-2xl">
            <p className="text-xs text-slate-400 mb-0.5 font-medium">প্রত্যাশিত মজুরি</p>
            <p className="font-semibold text-emerald-300 text-sm">{worker.dailyWage}</p>
          </div>
        </div>

        {/* Skill Tags */}
        <div>
          <p className="text-xs font-semibold text-slate-400 mb-2">যাচাইকৃত শীর্ষ দক্ষতা</p>
          <div className="flex flex-wrap gap-1.5">
            {worker.skills.map((skill, sidx) => (
              <span
                key={sidx}
                className="px-2.5 py-1 rounded-xl text-xs font-semibold bg-emerald-500/20 text-emerald-200 border border-emerald-400/30 backdrop-blur-sm"
              >
                {skill}
              </span>
            ))}
          </div>
        </div>
      </div>

      {/* Expandable Interactive Drawer (Unfolds on "+" click) */}
      {isExpanded && (
        <div className="pt-4 border-t border-white/15 animate-slideDown space-y-3 relative z-10">
          <div className="bg-black/30 p-3.5 rounded-2xl border border-white/10 text-xs space-y-2">
            <div className="flex items-center justify-between text-slate-300">
              <span>এনআইডি ভেরিফিকেশন:</span>
              <span className="text-emerald-400 font-semibold flex items-center gap-1">
                <CheckCircle2 size={12} /> ১০০% ম্যাচ
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span>সার্টিফিকেট প্রদানকারী:</span>
              <span className="text-white font-medium">{worker.certificateIssuer || 'বিটিইবি / এনএসডিএ'}</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span>সম্পন্ন কাজের সংখ্যা:</span>
              <span className="text-amber-300 font-semibold">{worker.completedJobs || '৪৫+ টি প্রজেক্ট'}</span>
            </div>
          </div>

          <div className="flex gap-2">
            <Link to={`/jobs`} className="flex-1">
              <Button
                fullWidth
                size="sm"
                className="bg-emerald-600 hover:bg-emerald-500 text-white font-semibold rounded-xl text-xs py-2.5"
              >
                সরাসরি কাজ অফার করুন
              </Button>
            </Link>
            <Link to={`/worker/skill-passport`} className="w-10 flex-shrink-0">
              <button className="w-full h-full bg-white/10 hover:bg-white/20 border border-white/20 rounded-xl flex items-center justify-center text-white transition-colors" title="স্কিল পাসপোর্ট দেখুন">
                <Eye size={16} />
              </button>
            </Link>
          </div>
        </div>
      )}

      {/* Card Footer */}
      {!isExpanded && (
        <div className="pt-3 border-t border-white/10 flex items-center justify-between text-xs text-slate-400">
          <span className="flex items-center gap-1 text-emerald-400 font-semibold">
            {worker.badge}
          </span>
          <span className="text-xs text-slate-400">বিস্তারিত দেখতে + চাপুন</span>
        </div>
      )}
    </div>
  );
};

/**
 * Main Interactive Card Scroll Section (Abron Studio Dribbble Inspiration)
 */
const InteractiveCardScroll = () => {
  const scrollContainerRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [expandedCardId, setExpandedCardId] = useState(null);
  const [isAutoPlay, setIsAutoPlay] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState('all');
  const [isDragging, setIsDragging] = useState(false);
  const [startX, setStartX] = useState(0);
  const [scrollLeft, setScrollLeft] = useState(0);



  const filterTabs = [
    { id: 'all', label: 'সকল ক্যাটাগরি' },
    { id: 'electrical', label: 'ইলেকট্রিক্যাল' },
    { id: 'construction', label: 'রাজমিস্ত্রি ও নির্মাণ' },
    { id: 'tailoring', label: 'দর্জি ও গার্মেন্টস' },
    { id: 'driving', label: 'হেভি ড্রাইভার' },
    { id: 'plumbing', label: 'প্লাম্বিং' },
  ];

  const filteredWorkers = selectedFilter === 'all'
    ? passportExamples
    : passportExamples.filter(w => w.category === selectedFilter);

  const autoAdvance = useEffectEvent(() => {
    const container = scrollContainerRef.current;
    if (!container || filteredWorkers.length === 0) return;
    const nextIndex = (activeIndex + 1) % filteredWorkers.length;
    setActiveIndex(nextIndex);
    container.scrollTo({ left: nextIndex * (360 + 24), behavior: 'smooth' });
  });

  // Auto-play timer
  useEffect(() => {
    if (!isAutoPlay || isDragging || expandedCardId) return undefined;
    const interval = window.setInterval(autoAdvance, 4500);
    return () => window.clearInterval(interval);
  }, [isAutoPlay, activeIndex, filteredWorkers.length, isDragging, expandedCardId]);

  const scrollToPrev = () => {
    if (!scrollContainerRef.current) return;
    const prevIdx = activeIndex === 0 ? filteredWorkers.length - 1 : activeIndex - 1;
    scrollToIndex(prevIdx);
  };

  const scrollToIndex = (idx) => {
    if (!scrollContainerRef.current) return;
    setActiveIndex(idx);
    const container = scrollContainerRef.current;
    const cardWidth = 360 + 24; // width + gap
    container.scrollTo({
      left: idx * cardWidth,
      behavior: 'smooth',
    });
  };

  const scrollToNext = () => {
    if (!scrollContainerRef.current || filteredWorkers.length === 0) return;
    scrollToIndex((activeIndex + 1) % filteredWorkers.length);
  };

  const handleToggleExpand = (id) => {
    setExpandedCardId(expandedCardId === id ? null : id);
  };

  // Drag to scroll handlers
  const handleMouseDown = (e) => {
    setIsDragging(true);
    setStartX(e.pageX - scrollContainerRef.current.offsetLeft);
    setScrollLeft(scrollContainerRef.current.scrollLeft);
  };

  const handleMouseLeave = () => setIsDragging(false);
  const handleMouseUp = () => setIsDragging(false);

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    e.preventDefault();
    const x = e.pageX - scrollContainerRef.current.offsetLeft;
    const walk = (x - startX) * 1.5;
    scrollContainerRef.current.scrollLeft = scrollLeft - walk;
  };

  // Track scroll position for active pill update
  const handleScroll = () => {
    if (!scrollContainerRef.current) return;
    const container = scrollContainerRef.current;
    const cardWidth = 360 + 24;
    const currentIdx = Math.round(container.scrollLeft / cardWidth);
    if (currentIdx !== activeIndex && currentIdx >= 0 && currentIdx < filteredWorkers.length) {
      setActiveIndex(currentIdx);
    }
  };

  return (
    <section className="py-16 sm:py-24 bg-slate-900 text-white relative overflow-hidden">
      {/* Background Ambient Glows */}

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
          <div>
            <h2 className="text-3xl font-medium">শ্রমিক আইডি ও স্কিল পাসপোর্ট</h2>
            <p className="text-slate-400 text-sm sm:text-base mt-2 max-w-2xl">
              যাচাইয়ের তথ্য দেখতে কার্ডের + চাপুন
            </p>
          </div>

          {/* Navigation Controls & Auto-play Toggle */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => setIsAutoPlay(!isAutoPlay)}
              className={`p-2.5 rounded-2xl border transition-colors ${
                isAutoPlay
                  ? 'bg-emerald-600/20 border-emerald-500/40 text-emerald-400 hover:bg-emerald-600/30'
                  : 'bg-slate-800 border-slate-700 text-slate-400 hover:text-white'
              }`}
              title={isAutoPlay ? 'অটো-স্ক্রোল বন্ধ করুন' : 'অটো-স্ক্রোল চালু করুন'}
            >
              {isAutoPlay ? <Pause size={18} /> : <Play size={18} />}
            </button>

            <button
              onClick={scrollToPrev}
              className="p-2.5 rounded-2xl bg-slate-800 hover:bg-slate-700 border border-slate-700 text-white hover:border-emerald-500 transition-colors"
              aria-label="পূর্ববর্তী কার্ড"
            >
              <ChevronLeft size={20} />
            </button>

            <button
              onClick={scrollToNext}
              className="p-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-semibold transition-colors"
              aria-label="পরবর্তী কার্ড"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        {/* Category Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-none mb-8">
          {filterTabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => {
                setSelectedFilter(tab.id);
                setActiveIndex(0);
                if (scrollContainerRef.current) {
                  scrollContainerRef.current.scrollTo({ left: 0, behavior: 'smooth' });
                }
              }}
              className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors whitespace-nowrap border ${
                selectedFilter === tab.id
                  ? 'bg-emerald-600 text-white border-emerald-500'
                  : 'bg-slate-800/80 text-slate-300 border-slate-700/80 hover:bg-slate-700 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Horizontal Interactive Card Scroll Track */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          onMouseDown={handleMouseDown}
          onMouseLeave={handleMouseLeave}
          onMouseUp={handleMouseUp}
          onMouseMove={handleMouseMove}
          className="flex gap-6 overflow-x-auto pb-8 pt-4 scrollbar-none snap-x snap-mandatory cursor-grab active:cursor-grabbing"
          style={{ scrollBehavior: 'smooth' }}
        >
          {filteredWorkers.map((worker, idx) => (
            <div key={worker.id} className="snap-center">
              <PassportCard
                worker={worker}
                isActive={idx === activeIndex}
                isExpanded={expandedCardId === worker.id}
                onToggleExpand={handleToggleExpand}
              />
            </div>
          ))}
        </div>

        {/* Progress Bar & Slide Index Counter */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-800">
          <div className="flex items-center gap-2">
            {filteredWorkers.map((_, idx) => (
              <button
                key={idx}
                onClick={() => scrollToIndex(idx)}
                className={`h-2 rounded-full transition-colors duration-150 ${
                  idx === activeIndex
                    ? 'w-8 bg-emerald-500'
                    : 'w-2 bg-slate-700 hover:bg-slate-600'
                }`}
                aria-label={`কার্ড ${idx + 1}`}
              />
            ))}
          </div>

          <div className="text-xs font-mono text-slate-400">
            কার্ড <span className="text-white font-semibold">{activeIndex + 1}</span> / {filteredWorkers.length}
          </div>
        </div>
      </div>
    </section>
  );
};

export default InteractiveCardScroll;

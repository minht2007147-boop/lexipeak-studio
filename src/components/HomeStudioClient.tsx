'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  Clock,
  Crown,
  Filter,
  Flame,
  Headphones,
  Quote,
  RefreshCw,
  Search,
  Sparkles,
  Trophy,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Lock,
  Layers,
  Target,
  BookCheck,
  PlayCircle,
  Trash2,
} from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase-client';
import { useAuth } from '@/context/AuthContext';
import { ALL_SEED_SUMMARIES } from '@/lib/seed';
import { clearExamDraft, ExamDraft, listAllExamDrafts } from '@/lib/exam-draft';
import { ExamCategory, ExamSubmission, ExamSummary, VocabProgress } from '@/types/exam';
import { ExamSvgCover } from './ExamSvgCover';
import { ExamStartModal } from './ExamStartModal';

const EXAM_COUNTDOWNS = [
  {
    id: 'nec',
    label: 'HSGQG (NEC)',
    fullTitle: 'Kỳ thi Chọn Học Sinh Giỏi Quốc Gia THPT',
    targetMonthDay: [0, 5], // Jan 5 next cycle
    badge: 'Mục tiêu Giải Nhất / Nhì QG',
  },
  {
    id: 'chuyen10',
    label: 'Chuyên Anh 10',
    fullTitle: 'Kỳ thi Tuyển sinh Lớp 10 Chuyên Tiếng Anh',
    targetMonthDay: [5, 6], // June 6
    badge: 'Sở Hà Nội · TP.HCM · Các tỉnh',
  },
  {
    id: 'ielts',
    label: 'IELTS Academic',
    fullTitle: 'Đợt thi IELTS Academic Quý tiếp theo',
    targetMonthDay: [2, 15], // March 15
    badge: 'Mục tiêu Overall 8.0–8.5+',
  },
];

const MOTIVATIONAL_QUOTES = [
  {
    en: 'Excellence is not an act, but a habit forged through deliberate daily practice.',
    vi: 'Sự xuất sắc không phải hành động nhất thời, mà là thói quen trui rèn qua luyện tập có chủ đích mỗi ngày.',
    author: 'LexiPeak Academic Motto',
  },
  {
    en: 'Precision in language reflects precision in thought.',
    vi: 'Sự chuẩn xác trong ngôn từ phản chiếu sự sắc bén trong tư duy.',
    author: 'NEC Writing Seminar',
  },
  {
    en: 'Shedding temporal myopia begins when you treat every mock paper as a foundation for mastery.',
    vi: 'Mỗi đề luyện chuyên sâu hôm nay là viên gạch đặt nền móng cho bản lĩnh phòng thi thực chiến.',
    author: 'Inspired by An Giang Vòng 2 Reading',
  },
  {
    en: 'Do not merely count the papers you finish; extract every collocation, trap, and nuance from them.',
    vi: 'Đừng chỉ đếm số đề đã làm; hãy chắt lọc từng collocation, bẫy tư duy và sắc thái học thuật từ mỗi câu.',
    author: 'C2 Masterclass Principle',
  },
];

const CATEGORIES: ('Tất cả' | ExamCategory)[] = [
  'Tất cả',
  'HSGQG (NEC)',
  'Chuyên Anh 10',
  'IELTS Academic',
  'Olympic 30/4',
];

function getNextTargetDate(month: number, day: number): Date {
  const now = new Date();
  let year = now.getFullYear();
  let target = new Date(year, month, day, 7, 30, 0);
  if (target.getTime() <= now.getTime() + 86400000 * 3) {
    target = new Date(year + 1, month, day, 7, 30, 0);
  }
  return target;
}

export function HomeStudioClient() {
  const { user, profile, isVip, openVipModal, openAuthModal } = useAuth();

  const [exams, setExams] = useState<ExamSummary[]>(ALL_SEED_SUMMARIES);
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);
  const [vocabProgress, setVocabProgress] = useState<VocabProgress[]>([]);

  // Countdown + Quote + Calendar state
  const [selectedCountdownId, setSelectedCountdownId] = useState('nec');
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [calendarCursor, setCalendarCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selectedDayIso, setSelectedDayIso] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );

  // Filter state
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Tất cả' | ExamCategory>('Tất cả');
  const [accessFilter, setAccessFilter] = useState<'all' | 'free' | 'vip'>('all');
  const [audioOnly, setAudioOnly] = useState(false);
  const [selectedExamForModal, setSelectedExamForModal] = useState<ExamSummary | null>(null);
  const [activeDrafts, setActiveDrafts] = useState<ExamDraft[]>([]);

  useEffect(() => {
    setActiveDrafts(listAllExamDrafts());
  }, []);

  // Seed catalog once via API and subscribe to public /exams collection
  useEffect(() => {
    fetch('/api/catalog').catch(() => {});

    const q = query(collection(db, 'exams'), where('isPublic', '==', true));
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => d.data() as ExamSummary);
          list.sort((a, b) => {
            if (a.featured && !b.featured) return -1;
            if (!a.featured && b.featured) return 1;
            const pa = a.displayPriority ?? (a.slug === 'ielts-reading-texting-the-television' ? 2 : 99);
            const pb = b.displayPriority ?? (b.slug === 'ielts-reading-texting-the-television' ? 2 : 99);
            if (pa !== pb) return pa - pb;
            return b.durationMin - a.durationMin;
          });
          setExams(list);
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'exams');
        } catch {
          // Keep seed catalog fallback visible
        }
      }
    );
    return () => unsub();
  }, []);

  // Scoped user submissions & SRS progress listeners (only when authenticated)
  useEffect(() => {
    if (!user) {
      setSubmissions([]);
      setVocabProgress([]);
      return;
    }

    const subQuery = query(collection(db, 'submissions'), where('ownerId', '==', user.uid));
    const unsubSub = onSnapshot(
      subQuery,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ExamSubmission);
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setSubmissions(list);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'submissions');
        } catch {}
      }
    );

    const vocQuery = query(collection(db, 'vocab_progress'), where('ownerId', '==', user.uid));
    const unsubVoc = onSnapshot(
      vocQuery,
      (snap) => {
        setVocabProgress(snap.docs.map((d) => d.data() as VocabProgress));
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'vocab_progress');
        } catch {}
      }
    );

    return () => {
      unsubSub();
      unsubVoc();
    };
  }, [user]);

  const activeCountdown =
    EXAM_COUNTDOWNS.find((c) => c.id === selectedCountdownId) || EXAM_COUNTDOWNS[0];
  const targetDate = getNextTargetDate(
    activeCountdown.targetMonthDay[0],
    activeCountdown.targetMonthDay[1]
  );
  const diffMs = Math.max(0, targetDate.getTime() - Date.now());
  const countdownDays = Math.floor(diffMs / 86400000);
  const countdownHours = Math.floor((diffMs % 86400000) / 3600000);

  // Study dates set for Interactive Calendar
  const activeDatesSet = useMemo(() => {
    const s = new Set<string>(profile?.studyDates || []);
    submissions.forEach((sub) => s.add(sub.createdAt.slice(0, 10)));
    vocabProgress.forEach((vp) => s.add(vp.updatedAt.slice(0, 10)));
    return s;
  }, [profile?.studyDates, submissions, vocabProgress]);

  // Calendar grid helper
  const calendarCells = useMemo(() => {
    const { year, month } = calendarCursor;
    const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7; // Mon=0..Sun=6
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const cells: { day: number | null; iso: string | null }[] = [];
    for (let i = 0; i < firstDayOfWeek; i++) cells.push({ day: null, iso: null });
    for (let d = 1; d <= daysInMonth; d++) {
      const mm = String(month + 1).padStart(2, '0');
      const dd = String(d).padStart(2, '0');
      cells.push({ day: d, iso: `${year}-${mm}-${dd}` });
    }
    return cells;
  }, [calendarCursor]);

  // Live 5 Metrics
  const avgPercentage = useMemo(() => {
    if (submissions.length === 0) return 0;
    const sum = submissions.reduce((acc, s) => acc + (s.percentage || 0), 0);
    return Math.round(sum / submissions.length);
  }, [submissions]);

  const masteredVocabCount = useMemo(
    () => vocabProgress.filter((v) => v.repetitions >= 1).length,
    [vocabProgress]
  );

  // 4-Category breakdown
  const categoryBreakdown = useMemo(() => {
    const cats: ExamCategory[] = [
      'HSGQG (NEC)',
      'Chuyên Anh 10',
      'IELTS Academic',
      'Olympic 30/4',
    ];
    return cats.map((cat) => {
      const catExams = exams.filter((e) => e.category === cat);
      const completedSlugs = new Set(
        submissions.filter((s) => s.category === cat).map((s) => s.examSlug)
      );
      const total = Math.max(1, catExams.length);
      const done = completedSlugs.size;
      return {
        category: cat,
        done,
        total: catExams.length,
        pct: Math.min(100, Math.round((done / total) * 100)),
      };
    });
  }, [exams, submissions]);

  // Filtered exams
  const filteredExams = useMemo(() => {
    return exams.filter((exam) => {
      if (selectedCategory !== 'Tất cả' && exam.category !== selectedCategory) return false;
      if (accessFilter !== 'all' && exam.access !== accessFilter) return false;
      if (audioOnly && !exam.hasAudio) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const hay = `${exam.title} ${exam.subtitle} ${exam.provinceOrSource} ${exam.tags.join(' ')}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [exams, selectedCategory, accessFilter, audioOnly, searchTerm]);

  const featuredExam = filteredExams.find((e) => e.featured);
  const regularExams = filteredExams.filter((e) => !e.featured);
  const quote = MOTIVATIONAL_QUOTES[quoteIdx];
  const submissionsOnSelectedDay = submissions.filter(
    (s) => s.createdAt.slice(0, 10) === selectedDayIso
  );

  const formatDraftTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const hh = Math.floor(s / 3600);
    const mm = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-6">
      {/* 0. Auto-Save Resume Banner for Unfinished Drafts */}
      {activeDrafts.length > 0 && (
        <section
          id="homepage-resume-banner"
          className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-emerald-50/60 p-4 sm:p-5 shadow-xs space-y-3"
        >
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-700">
            <PlayCircle className="h-4 w-4 text-indigo-600" />
            Tiếp tục bài thi đang làm dở ({activeDrafts.length})
          </div>
          <div className="space-y-2.5">
            {activeDrafts.slice(0, 3).map((draft) => (
              <div
                key={draft.slug}
                className="flex flex-col justify-between gap-3 rounded-xl border border-indigo-100 bg-white px-4 py-3 sm:flex-row sm:items-center shadow-2xs"
              >
                <div className="min-w-0 space-y-1">
                  <div className="truncate text-sm font-extrabold text-slate-900">
                    {draft.title}
                  </div>
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                    <span className="rounded-md bg-indigo-50 px-2 py-0.5 font-mono font-bold text-indigo-700">
                      Đã làm: {draft.answeredCount}/{draft.totalCount || '?'} câu
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 font-mono font-bold text-amber-800">
                      <Clock className="h-3 w-3" />
                      Còn lại: {formatDraftTime(draft.remainingSec)}
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-semibold text-slate-600">
                      {draft.examMode === 'real' ? 'Thi Thật' : 'Luyện Tập'}
                    </span>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    id={`clear-draft-btn-${draft.slug}`}
                    onClick={() => {
                      clearExamDraft(draft.slug);
                      setActiveDrafts((prev) => prev.filter((d) => d.slug !== draft.slug));
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-bold text-slate-600 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Xóa nháp
                  </button>
                  <Link
                    href={`/exam/${draft.slug}`}
                    id={`resume-draft-btn-${draft.slug}`}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-2xs hover:bg-indigo-700"
                  >
                    Làm tiếp ngay
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* 1. Multi-Exam Countdown Banner + Motivational Quote + Interactive Monthly Study Calendar */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 flex flex-col justify-between rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs">
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Chọn kỳ thi đếm ngược">
                {EXAM_COUNTDOWNS.map((item) => {
                  const active = item.id === selectedCountdownId;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      id={`countdown-tab-${item.id}`}
                      onClick={() => setSelectedCountdownId(item.id)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-indigo-600 text-white shadow-2xs'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  );
                })}
              </div>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
                {activeCountdown.badge}
              </span>
            </div>

            <div className="mt-5 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
              <div>
                <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900">
                  {activeCountdown.fullTitle}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Phòng thi mô phỏng CBT màn hình kéo dãn 2 bên · Chế độ Thi Thật 180 phút & AI Writing Examiner.
                </p>
              </div>

              <div className="flex shrink-0 items-center gap-2.5">
                <div className="rounded-xl border border-indigo-100 bg-indigo-50/70 px-4 py-2.5 text-center">
                  <div className="font-mono text-2xl font-extrabold text-indigo-700">
                    {countdownDays}
                  </div>
                  <div className="text-[11px] font-semibold text-slate-600">Ngày còn lại</div>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-center">
                  <div className="font-mono text-2xl font-extrabold text-slate-800">
                    {String(countdownHours).padStart(2, '0')}h
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500">Giờ</div>
                </div>
              </div>
            </div>
          </div>

          {/* Refreshable Motivational Quote */}
          <div className="mt-5 flex items-start justify-between gap-3 rounded-xl border border-slate-200/80 bg-[#F8FAFC] p-3.5">
            <div className="flex items-start gap-2.5">
              <Quote className="mt-0.5 h-4 w-4 shrink-0 text-indigo-500" />
              <div>
                <p className="text-xs font-semibold italic text-slate-800">“{quote.en}”</p>
                <p className="mt-0.5 text-xs text-slate-600">{quote.vi}</p>
              </div>
            </div>
            <button
              type="button"
              id="refresh-quote-btn"
              onClick={() => setQuoteIdx((i) => (i + 1) % MOTIVATIONAL_QUOTES.length)}
              title="Đổi câu truyền cảm hứng"
              className="shrink-0 rounded-lg border border-slate-200 bg-white p-2 text-slate-500 transition hover:border-indigo-300 hover:text-indigo-600"
            >
              <RefreshCw className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Interactive Monthly Study Calendar */}
        <div className="lg:col-span-4 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <CalendarIcon className="h-4 w-4 text-indigo-600" />
              <span className="text-sm font-bold text-slate-900">
                Lịch học Tháng {calendarCursor.month + 1}/{calendarCursor.year}
              </span>
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                id="cal-prev-month"
                onClick={() =>
                  setCalendarCursor((c) =>
                    c.month === 0 ? { year: c.year - 1, month: 11 } : { year: c.year, month: c.month - 1 }
                  )
                }
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Tháng trước"
              >
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button
                type="button"
                id="cal-next-month"
                onClick={() =>
                  setCalendarCursor((c) =>
                    c.month === 11 ? { year: c.year + 1, month: 0 } : { year: c.year, month: c.month + 1 }
                  )
                }
                className="rounded-md p-1 text-slate-500 hover:bg-slate-100"
                aria-label="Tháng sau"
              >
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-7 text-center text-[11px] font-semibold text-slate-400">
            {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
              <div key={d} className="py-1">
                {d}
              </div>
            ))}
          </div>

          <div className="mt-1 grid grid-cols-7 gap-1 text-center text-xs">
            {calendarCells.map((cell, idx) => {
              if (!cell.day || !cell.iso) {
                return <div key={`empty-${idx}`} className="h-7" />;
              }
              const studied = activeDatesSet.has(cell.iso);
              const isSelected = cell.iso === selectedDayIso;
              const isToday = cell.iso === new Date().toISOString().slice(0, 10);

              return (
                <button
                  key={cell.iso}
                  type="button"
                  onClick={() => setSelectedDayIso(cell.iso!)}
                  className={`relative flex h-7 w-full items-center justify-center rounded-lg font-semibold transition ${
                    isSelected
                      ? 'bg-indigo-600 text-white'
                      : studied
                      ? 'bg-emerald-100 text-emerald-800'
                      : isToday
                      ? 'bg-slate-100 text-indigo-700 ring-1 ring-indigo-300'
                      : 'text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  {cell.day}
                </button>
              );
            })}
          </div>

          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-2.5 text-[11px] text-slate-600">
            <span>
              Ngày <strong className="text-slate-800">{selectedDayIso}</strong>:{' '}
              {submissionsOnSelectedDay.length > 0
                ? `${submissionsOnSelectedDay.length} bài đã nộp`
                : activeDatesSet.has(selectedDayIso)
                ? 'Đã ghi nhận phiên học'
                : 'Chưa có bài nộp'}
            </span>
            <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              {activeDatesSet.size} ngày tích cực
            </span>
          </div>
        </div>
      </section>

      {/* 2. Live 5-Metric Progress Bar + 4-Category Progress Breakdown */}
      <section className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-4">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <BookCheck className="h-4 w-4 text-indigo-600" />
              Đề đã hoàn thành
            </div>
            <div className="mt-1 font-mono text-xl font-extrabold text-slate-900">
              {submissions.length} <span className="text-xs font-normal text-slate-500">lượt thi</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Trophy className="h-4 w-4 text-amber-500" />
              Hiệu suất trung bình
            </div>
            <div className="mt-1 font-mono text-xl font-extrabold text-slate-900">
              {avgPercentage}%
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Flame className="h-4 w-4 text-rose-500" />
              Ngày học tích lũy
            </div>
            <div className="mt-1 font-mono text-xl font-extrabold text-slate-900">
              {activeDatesSet.size} <span className="text-xs font-normal text-slate-500">ngày</span>
            </div>
          </div>

          <div className="rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Sparkles className="h-4 w-4 text-emerald-600" />
              Từ vựng SRS C1–C2
            </div>
            <div className="mt-1 font-mono text-xl font-extrabold text-slate-900">
              {masteredVocabCount}/12 <span className="text-xs font-normal text-slate-500">thẻ</span>
            </div>
          </div>

          <div className="col-span-2 sm:col-span-1 rounded-xl border border-slate-100 bg-[#F8FAFC] p-3.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
              <Target className="h-4 w-4 text-indigo-600" />
              Hạng tài khoản
            </div>
            <div className="mt-1 flex items-center justify-between">
              <span className="text-sm font-extrabold uppercase text-indigo-700">
                {profile?.plan ? `Gói ${profile.plan}` : 'Khách / Free'}
              </span>
              {!user ? (
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="text-xs font-semibold text-indigo-600 hover:underline"
                >
                  Lưu tiến độ
                </button>
              ) : !isVip ? (
                <button
                  type="button"
                  onClick={() => openVipModal('pro', 'vietqr')}
                  className="text-xs font-semibold text-amber-600 hover:underline"
                >
                  Nâng cấp
                </button>
              ) : null}
            </div>
          </div>
        </div>

        {/* 4-Category Progress Breakdown */}
        <div className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 lg:grid-cols-4">
          {categoryBreakdown.map((item) => (
            <div key={item.category} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <span className="font-bold text-slate-700">{item.category}</span>
                <span className="font-mono font-semibold text-slate-500">
                  {item.done}/{item.total} đề ({item.pct}%)
                </span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-indigo-600 transition-all duration-300"
                  style={{ width: `${Math.max(item.done > 0 ? 12 : 4, item.pct)}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Sticky Filter Sidebar + 2-Column Exam Catalog */}
      <section className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
        {/* Sticky Filter Sidebar */}
        <aside className="lg:col-span-3 lg:sticky lg:top-20 rounded-2xl border border-slate-200/90 bg-white p-5 shadow-2xs space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <Filter className="h-4 w-4 text-indigo-600" />
              Bộ lọc Kho đề thi
            </div>
            {(selectedCategory !== 'Tất cả' || accessFilter !== 'all' || audioOnly || searchTerm) && (
              <button
                type="button"
                id="reset-catalog-filters"
                onClick={() => {
                  setSelectedCategory('Tất cả');
                  setAccessFilter('all');
                  setAudioOnly(false);
                  setSearchTerm('');
                }}
                className="text-xs font-semibold text-indigo-600 hover:underline"
              >
                Đặt lại
              </button>
            )}
          </div>

          <div>
            <label htmlFor="catalog-search-input" className="mb-1.5 block text-xs font-semibold text-slate-600">
              Tìm theo tỉnh, chủ đề, kỹ năng
            </label>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                id="catalog-search-input"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="VD: An Giang, NEC, IELTS..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs font-medium text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-600">Nhóm kỳ thi</div>
            <div className="space-y-1">
              {CATEGORIES.map((cat) => {
                const count =
                  cat === 'Tất cả' ? exams.length : exams.filter((e) => e.category === cat).length;
                const active = selectedCategory === cat;
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-xs font-semibold transition ${
                      active
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <span>{cat}</span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[11px] ${
                        active ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {count}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="mb-2 text-xs font-semibold text-slate-600">Quyền truy cập</div>
            <div className="grid grid-cols-3 gap-1.5">
              {[
                { id: 'all', label: 'Tất cả' },
                { id: 'free', label: 'Miễn phí' },
                { id: 'vip', label: 'VIP' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAccessFilter(opt.id as 'all' | 'free' | 'vip')}
                  className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                    accessFilter === opt.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-200 bg-slate-50/70 p-3">
            <span className="flex items-center gap-2 text-xs font-semibold text-slate-700">
              <Headphones className="h-4 w-4 text-indigo-600" />
              Có Audio + Script song ngữ
            </span>
            <input
              type="checkbox"
              checked={audioOnly}
              onChange={(e) => setAudioOnly(e.target.checked)}
              className="h-4 w-4 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
            />
          </label>

          {/* Mini VIP Promo Card inside Sidebar */}
          {!isVip && (
            <div className="rounded-xl border border-amber-200 bg-amber-50/80 p-3.5 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-amber-900">
                <Crown className="h-4 w-4 text-amber-600" />
                Gói VIP Đội Tuyển & IELTS
              </div>
              <p className="text-[11px] leading-relaxed text-amber-800">
                Mở khóa trọn bộ Đề Chọn ĐTQG An Giang 2026–2027 Vòng 2 (105 câu + Audio + Script song ngữ) chỉ từ 59.000đ.
              </p>
              <Link
                href="/pricing"
                className="inline-flex w-full items-center justify-center gap-1 rounded-lg bg-amber-500 py-2 text-xs font-bold text-white transition hover:bg-amber-600"
              >
                Xem 4 gói VIP & VietQR
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}
        </aside>

        {/* Main Catalog Area */}
        <div className="lg:col-span-9 space-y-5">
          {/* Pinned FEATURED FULL EXAM #1 Card */}
          {featuredExam && (
            <article className="overflow-hidden rounded-2xl border-2 border-amber-300 bg-white shadow-sm transition hover:shadow-md">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 bg-amber-50/90 px-5 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">
                    <Crown className="h-3 w-3" />
                    VIP · Đề Đinh Ghim Đầu Bảng
                  </span>
                  <span className="text-xs font-bold text-amber-900">
                    {featuredExam.provinceOrSource} · Full Exam 180 Phút
                  </span>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-800">
                  <Layers className="h-3.5 w-3.5" />4 Phần thi · 105 Câu + 2 Bài Viết
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="md:col-span-8 p-5 sm:p-6 flex flex-col justify-between">
                  <div>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                      {featuredExam.title}
                    </h2>
                    <p className="mt-2 text-sm leading-relaxed text-slate-600">
                      {featuredExam.subtitle}
                    </p>
                    <div className="mt-3.5 flex flex-wrap gap-1.5">
                      {featuredExam.tags.map((t) => (
                        <span
                          key={t}
                          className="rounded-md bg-slate-100 px-2.5 py-1 text-[11px] font-semibold text-slate-700"
                        >
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    {isVip ? (
                      <Link
                        href={`/exam/${featuredExam.slug}`}
                        id={`open-featured-exam-${featuredExam.slug}`}
                        className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700"
                      >
                        Vào Phòng Thi 180 Phút
                        <ArrowRight className="h-4 w-4" />
                      </Link>
                    ) : (
                      <>
                        <Link
                          href={`/exam/${featuredExam.slug}`}
                          id={`preview-featured-exam-${featuredExam.slug}`}
                          className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-xs transition hover:bg-indigo-700"
                        >
                          Xem cấu trúc đề & Mở khóa VIP
                          <ArrowRight className="h-4 w-4" />
                        </Link>
                        <button
                          type="button"
                          onClick={() => openVipModal('elite', 'vietqr')}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                        >
                          <Crown className="h-3.5 w-3.5 text-amber-600" />
                          Mở khóa bằng VietQR / PIN
                        </button>
                      </>
                    )}
                  </div>
                </div>

                <div className="md:col-span-4 border-t md:border-l md:border-t-0 border-slate-100 bg-[#FAFBFD] p-5 flex flex-col justify-center space-y-2.5 text-xs">
                  <div className="font-bold uppercase tracking-wider text-slate-400">
                    Cấu trúc chuẩn Hướng dẫn chấm
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
                    <span className="font-semibold text-slate-700">I. Listening (Audio 29:33)</span>
                    <span className="font-mono font-bold text-indigo-700">Q1–35 · 5.0đ</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
                    <span className="font-semibold text-slate-700">II.1 Language in Use</span>
                    <span className="font-mono font-bold text-indigo-700">Q36–55 · 3.0đ</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
                    <span className="font-semibold text-slate-700">II.2 Reading Comp.</span>
                    <span className="font-mono font-bold text-indigo-700">Q56–105 · 5.0đ</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-white p-2.5 ring-1 ring-slate-200/70">
                    <span className="font-semibold text-slate-700">III. Writing (Table + Essay)</span>
                    <span className="font-mono font-bold text-indigo-700">2 Bài · 5.0đ</span>
                  </div>
                </div>
              </div>
            </article>
          )}

          {/* 2-Column Regular Exam Grid */}
          {regularExams.length === 0 && !featuredExam ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
              <p className="text-sm font-semibold text-slate-700">
                Không tìm thấy đề thi nào khớp bộ lọc hiện tại.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {regularExams.map((exam) => {
                const completed = submissions.some((s) => s.examSlug === exam.slug);
                const locked = exam.access === 'vip' && !isVip;

                return (
                  <article
                    key={exam.slug}
                    className="group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-md"
                  >
                    <div>
                      <ExamSvgCover
                        theme={exam.coverTheme}
                        category={exam.category}
                        level={exam.level}
                        durationMin={exam.durationMin}
                        hasAudio={exam.hasAudio}
                      />

                      <div className="p-5">
                        <div className="flex items-center justify-between gap-2">
                          {exam.access === 'free' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
                              Miễn phí
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-300">
                              <Crown className="h-3 w-3 text-amber-600" />
                              VIP
                            </span>
                          )}

                          <div className="flex items-center gap-2 text-xs text-slate-500">
                            {completed && (
                              <span className="inline-flex items-center gap-1 font-semibold text-emerald-600">
                                <CheckCircle2 className="h-3.5 w-3.5" />
                                Đã làm
                              </span>
                            )}
                            <span className="inline-flex items-center gap-1 font-medium">
                              <Clock className="h-3.5 w-3.5" />
                              {exam.questionCount} câu
                            </span>
                          </div>
                        </div>

                        <h3 className="mt-2.5 text-base font-bold text-slate-900 group-hover:text-indigo-700">
                          {exam.title}
                        </h3>
                        <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600">
                          {exam.subtitle}
                        </p>

                        <div className="mt-3 flex flex-wrap gap-1.5">
                          {exam.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600"
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/60 px-5 py-3">
                      <span className="text-xs font-medium text-slate-500">
                        {exam.provinceOrSource}
                      </span>
                      <button
                        type="button"
                        id={`exam-card-cta-${exam.slug}`}
                        onClick={() => setSelectedExamForModal(exam)}
                        className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${
                          locked
                            ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                            : 'bg-indigo-600 text-white hover:bg-indigo-700'
                        }`}
                      >
                        {locked ? (
                          <>
                            <Lock className="h-3.5 w-3.5" />
                            Mở khóa VIP
                          </>
                        ) : completed ? (
                          <>
                            Chi tiết / Làm lại
                            <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        ) : (
                          <>
                            Bắt đầu làm bài
                            <ArrowRight className="h-3.5 w-3.5" />
                          </>
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <ExamStartModal
        exam={selectedExamForModal}
        submissions={submissions}
        isVip={isVip}
        onClose={() => setSelectedExamForModal(null)}
        onUpgradeVip={() => openVipModal('elite', 'vietqr')}
      />
    </div>
  );
}

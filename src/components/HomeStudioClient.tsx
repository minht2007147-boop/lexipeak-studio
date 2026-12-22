'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Calendar as CalendarIcon,
  Clock,
  Crown,
  Flame,
  Headphones,
  RefreshCw,
  Search,
  Trophy,
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Lock,
  Layers,
  Target,
  BookCheck,
  PlayCircle,
  Trash2,
  List,
  X,
  RotateCcw,
  Sparkles,
  Check,
  Eye,
} from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase-client';
import { useAuth } from '@/context/AuthContext';
import { ALL_SEED_SUMMARIES } from '@/lib/seed';
import { clearExamDraft, ExamDraft, listAllExamDrafts } from '@/lib/exam-draft';
import { ExamCategory, ExamSubmission, ExamSummary, VocabProgress } from '@/types/exam';
import { ExamStartModal } from './ExamStartModal';

const EXAM_COUNTDOWNS = [
  {
    id: 'nec',
    label: 'HSGQG (NEC)',
    fullTitle: 'Kỳ thi Chọn Học Sinh Giỏi Quốc Gia THPT',
    targetMonthDay: [0, 5],
    badge: 'Mục tiêu Giải Nhất / Nhì QG',
  },
  {
    id: 'chuyen10',
    label: 'Chuyên Anh 10',
    fullTitle: 'Kỳ thi Tuyển sinh Lớp 10 Chuyên Tiếng Anh',
    targetMonthDay: [5, 6],
    badge: 'Sở Hà Nội · TP.HCM · Các tỉnh',
  },
  {
    id: 'ielts',
    label: 'IELTS Academic',
    fullTitle: 'Đợt thi IELTS Academic Quý tiếp theo',
    targetMonthDay: [2, 15],
    badge: 'Mục tiêu Overall 8.0–8.5+',
  },
];

const MOTIVATIONAL_QUOTES = [
  {
    en: 'Excellence is not an act, but a habit forged through deliberate daily practice.',
    vi: 'Sự xuất sắc là thói quen trui rèn qua luyện tập có chủ đích mỗi ngày.',
  },
  {
    en: 'Precision in language reflects precision in thought.',
    vi: 'Sự chuẩn xác trong ngôn từ phản chiếu sự sắc bén trong tư duy.',
  },
  {
    en: 'Treat every mock paper as a blueprint for mastery on exam day.',
    vi: 'Mỗi đề luyện chuyên sâu hôm nay là viên gạch đặt nền móng cho bản lĩnh phòng thi thực chiến.',
  },
  {
    en: 'Extract every collocation, trap, and nuance from the papers you complete.',
    vi: 'Chắt lọc từng collocation, bẫy tư duy và sắc thái học thuật từ mỗi bài thi.',
  },
];

const EXAM_CODE_MAP: Record<
  string,
  {
    code: string;
    series: string;
    difficultyDots: number;
    practiceCount: string;
    bullets: string[];
    blueprint: string[];
  }
> = {
  'ielts-reading-texting-the-television': {
    code: 'IELTS-R02',
    series: 'CAMBRIDGE PASSAGE 3',
    difficultyDots: 4,
    practiceCount: '2,180+ lượt luyện',
    bullets: [
      '7 đoạn văn A–G chuẩn học thuật',
      'Matching Headings (i–ix) tự gạch chéo',
      'Bảng ma trận Radio Matrix A–F',
    ],
    blueprint: [
      'Q28–32: Matching Headings (i–ix) · 5 câu',
      'Q33–35: Multiple Choice 2 cột · 3 câu',
      'Q36–40: Matching Companies (A–F) · 5 câu',
    ],
  },
  'ielts-reading-urban-microclimates': {
    code: 'IELTS-R01',
    series: 'ACADEMIC READING',
    difficultyDots: 4,
    practiceCount: '1,840+ lượt luyện',
    bullets: [
      'T/F/NG dạng bảng ma trận chuẩn CBT',
      'Điền từ giới hạn 1 từ kiểm đếm trực tiếp',
      'Giải thích trích dẫn từng câu chi tiết',
    ],
    blueprint: [
      'Q1–4: True / False / Not Given · 4 câu',
      'Q5–6: Academic Multiple Choice · 2 câu',
      'Q7–8: 1-Word Summary Completion · 2 câu',
    ],
  },
  'ielts-writing-ai': {
    code: 'IELTS-W01',
    series: 'AI EXAMINER STUDIO',
    difficultyDots: 4,
    practiceCount: '1,560+ lượt luyện',
    bullets: [
      'Chấm điểm AI theo 4 tiêu chí IELTS',
      'Đếm từ thời gian thực & dàn ý học thuật',
      'Bài mẫu Band 8.5+ đi kèm sau nộp bài',
    ],
    blueprint: [
      'Task 1: Academic Data Synthesis (150+ words)',
      'Task 2: Argumentative Essay (250+ words)',
      'Chấm AI 4 tiêu chí: TA/TR · CC · LR · GRA',
    ],
  },
  'hsgqg-nec-c2-mini': {
    code: 'NEC-01',
    series: 'HSGQG C2 MINI MOCK',
    difficultyDots: 5,
    practiceCount: '1,420+ lượt luyện',
    bullets: [
      'Idioms C2 & Word Formation phân hóa',
      'Open Cloze học thuật tốc độ 30 phút',
      'Chấm tự động kèm phân tích bẫy chi tiết',
    ],
    blueprint: [
      'Q1–5: C2 Lexico-Grammar & Idioms · 5 câu',
      'Q6–10: Word Formation & Open Cloze · 5 câu',
    ],
  },
  'chuyen-anh-tphcm': {
    code: 'CA-HCM',
    series: 'CHUYÊN ANH 10',
    difficultyDots: 3,
    practiceCount: '1,910+ lượt luyện',
    bullets: [
      'Use of English & Sentence Transformation',
      'Trọng tâm ngữ pháp B2–C1 Sở TP.HCM',
      'Màn hình chia đôi kéo dãn 2 bên mượt mà',
    ],
    blueprint: [
      'Q1–4: Use of English & Collocations · 4 câu',
      'Q5–8: Word Form & Sentence Rewrite · 4 câu',
    ],
  },
  'chuyen-anh-so-ha-noi': {
    code: 'CA-HN',
    series: 'CHUYÊN ANH HÀ NỘI',
    difficultyDots: 4,
    practiceCount: '1,630+ lượt luyện',
    bullets: [
      'Tuyển chọn câu khó Hà Nội – Amsterdam',
      'Lexico-Grammar & Critical Reading C1–C2',
      'Đáp án giải thích chi tiết từng lựa chọn',
    ],
    blueprint: [
      'Q1–4: Advanced Grammar & Nuance · 4 câu',
      'Q5–8: Critical Reading & Cloze · 4 câu',
    ],
  },
  'olympic-30-4-c2': {
    code: 'OLY-304',
    series: 'OLYMPIC 30/4 GOLD',
    difficultyDots: 5,
    practiceCount: '1,290+ lượt luyện',
    bullets: [
      'Rare Idioms & Morphological Mastery',
      'Phân loại Huy chương Vàng chuẩn C2',
      'Lưu từ vựng khó 1 chạm sang SRS',
    ],
    blueprint: [
      'Q1–4: Rare C2 Idioms & Phrasal Verbs · 4 câu',
      'Q5–8: Classical Morphology & Cloze · 4 câu',
    ],
  },
};

function getNextTargetDate(month: number, day: number): Date {
  const now = new Date();
  const year = now.getFullYear();
  let target = new Date(year, month, day, 7, 30, 0);
  if (target.getTime() <= now.getTime() + 86400000 * 3) {
    target = new Date(year + 1, month, day, 7, 30, 0);
  }
  return target;
}

function getCardHeaderAccent(theme: ExamSummary['coverTheme']): string {
  switch (theme) {
    case 'cyan':
      return 'from-sky-50 via-indigo-50/70 to-white border-sky-100';
    case 'amber':
      return 'from-amber-50 via-orange-50/50 to-white border-amber-100';
    case 'emerald':
      return 'from-emerald-50 via-teal-50/50 to-white border-emerald-100';
    case 'rose':
      return 'from-rose-50 via-pink-50/50 to-white border-rose-100';
    default:
      return 'from-indigo-50 via-slate-50 to-white border-indigo-100';
  }
}

export function HomeStudioClient() {
  const { user, profile, isVip, openVipModal } = useAuth();

  const [exams, setExams] = useState<ExamSummary[]>(ALL_SEED_SUMMARIES);
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);
  const [vocabProgress, setVocabProgress] = useState<VocabProgress[]>([]);

  // Countdown + Quote + Calendar Popover
  const [selectedCountdownId, setSelectedCountdownId] = useState('nec');
  const [quoteIdx, setQuoteIdx] = useState(0);
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [calendarCursor, setCalendarCursor] = useState(() => {
    const d = new Date();
    return { year: d.getFullYear(), month: d.getMonth() };
  });
  const [selectedDayIso, setSelectedDayIso] = useState<string>(() =>
    new Date().toISOString().slice(0, 10)
  );

  // Filters, Progress Strip, TOC Drawer & Modal
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Tất cả' | ExamCategory>('Tất cả');
  const [accessFilter, setAccessFilter] = useState<'all' | 'free' | 'vip'>('all');
  const [audioOnly, setAudioOnly] = useState(false);
  const [progressExpanded, setProgressExpanded] = useState(false);
  const [tocOpen, setTocOpen] = useState(false);
  const [selectedExamForModal, setSelectedExamForModal] = useState<ExamSummary | null>(null);
  const [previewExam, setPreviewExam] = useState<ExamSummary | null>(null);
  const [activeDrafts, setActiveDrafts] = useState<ExamDraft[]>([]);
  const [heroSpot, setHeroSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 40,
    active: false,
  });

  useEffect(() => {
    setActiveDrafts(listAllExamDrafts());
  }, []);

  const handleHeroMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (
      typeof window !== 'undefined' &&
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        window.matchMedia('(pointer: coarse)').matches)
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = ((e.clientX - rect.left) / rect.width) * 100;
    const y = ((e.clientY - rect.top) / rect.height) * 100;
    setHeroSpot({ x, y, active: true });
  };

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
        } catch {}
      }
    );
    return () => unsub();
  }, []);

  // Scoped user submissions & SRS progress listeners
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

  const activeDatesSet = useMemo(() => {
    const s = new Set<string>(profile?.studyDates || []);
    submissions.forEach((sub) => s.add(sub.createdAt.slice(0, 10)));
    vocabProgress.forEach((vp) => s.add(vp.updatedAt.slice(0, 10)));
    return s;
  }, [profile?.studyDates, submissions, vocabProgress]);

  const calendarCells = useMemo(() => {
    const { year, month } = calendarCursor;
    const firstDayOfWeek = (new Date(year, month, 1).getDay() + 6) % 7;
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

  const avgPercentage = useMemo(() => {
    if (submissions.length === 0) return 0;
    const sum = submissions.reduce((acc, s) => acc + (s.percentage || 0), 0);
    return Math.round(sum / submissions.length);
  }, [submissions]);

  const masteredVocabCount = useMemo(
    () => vocabProgress.filter((v) => v.repetitions >= 1).length,
    [vocabProgress]
  );

  const filteredExams = useMemo(() => {
    return exams.filter((exam) => {
      if (selectedCategory !== 'Tất cả' && exam.category !== selectedCategory) return false;
      if (accessFilter !== 'all' && exam.access !== accessFilter) return false;
      if (audioOnly && !exam.hasAudio) return false;
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const codeInfo = EXAM_CODE_MAP[exam.slug];
        const hay = `${exam.title} ${exam.subtitle} ${exam.provinceOrSource} ${exam.tags.join(' ')} ${codeInfo?.code || ''}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [exams, selectedCategory, accessFilter, audioOnly, searchTerm]);

  const featuredExam = filteredExams.find((e) => e.featured);
  const regularExams = filteredExams.filter((e) => !e.featured);
  const ieltsExams = regularExams.filter((e) => e.category === 'IELTS Academic');
  const necAndChuyenExams = regularExams.filter((e) => e.category !== 'IELTS Academic');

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

  const scrollToSection = (id: string) => {
    setTocOpen(false);
    const el = document.getElementById(id);
    el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const renderExamBookCard = (exam: ExamSummary, idx: number) => {
    const completed = submissions.some((s) => s.examSlug === exam.slug);
    const locked = exam.access === 'vip' && !isVip;
    const meta = EXAM_CODE_MAP[exam.slug] || {
      code: exam.slug.slice(0, 8).toUpperCase(),
      series: exam.category.toUpperCase(),
      difficultyDots: 4,
      practiceCount: '980+ lượt luyện',
      bullets: exam.tags.slice(0, 3),
      blueprint: [`${exam.questionCount} câu hỏi · ${exam.durationMin} phút`],
    };
    const isHot = exam.slug === 'ielts-reading-texting-the-television' || exam.slug === 'chuyen-anh-so-ha-noi';

    return (
      <article
        key={`${exam.slug}-${selectedCategory}-${accessFilter}-${audioOnly}`}
        style={{ animationDelay: `${Math.min(idx * 55, 280)}ms` }}
        className="book-card stagger-fade-up group flex flex-col justify-between overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xs hover:border-indigo-300"
      >
        <div>
          {/* Minimalist Book-Cover Header Graphic */}
          <div className={`relative border-b bg-gradient-to-br p-4 pl-5 ${getCardHeaderAccent(exam.coverTheme)}`}>
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {isHot && (
                  <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white shadow-2xs">
                    HOT
                  </span>
                )}
                {exam.access === 'free' ? (
                  <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                    MIỄN PHÍ
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase tracking-wide text-white">
                    <Crown className="h-2.5 w-2.5" />
                    VIP
                  </span>
                )}
              </div>

              {/* Difficulty meter dots + Level */}
              <div className="flex items-center gap-1.5" title={`Độ khó ${meta.difficultyDots}/5 · ${exam.level}`}>
                <span className="flex items-center gap-0.5" aria-hidden="true">
                  {[1, 2, 3, 4, 5].map((dot) => (
                    <span
                      key={dot}
                      className={`h-1.5 w-1.5 rounded-full ${
                        dot <= meta.difficultyDots ? 'bg-indigo-600' : 'bg-slate-300/80'
                      }`}
                    />
                  ))}
                </span>
                <span className="font-mono text-[10px] font-bold tracking-wider text-slate-600">
                  {exam.level}
                </span>
              </div>
            </div>

            <div className="mt-3 flex items-end justify-between gap-2">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-widest text-indigo-600">
                  {meta.series}
                </div>
                <div className="mt-0.5 inline-block rounded-md bg-white/80 px-2 py-0.5 font-mono text-xl font-extrabold tracking-tight text-slate-900 shadow-2xs ring-1 ring-slate-200/80">
                  {meta.code}
                </div>
              </div>
              <button
                type="button"
                id={`quick-preview-${exam.slug}`}
                onClick={() => setPreviewExam(exam)}
                title="Xem nhanh cấu trúc đề thi"
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200/90 bg-white/90 px-2 py-1 text-[10px] font-bold text-slate-600 shadow-2xs transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700"
              >
                <Eye className="h-3 w-3" />
                Xem nhanh
              </button>
            </div>
          </div>

          {/* Scannable Card Body */}
          <div className="p-4 pl-5 sm:p-5 space-y-3">
            <h3 className="text-[15px] font-extrabold leading-snug text-slate-900 group-hover:text-indigo-700 line-clamp-2">
              {exam.title}
            </h3>

            <ul className="space-y-1.5 text-xs text-slate-600">
              {meta.bullets.map((b, bIdx) => (
                <li key={bIdx} className="flex items-start gap-2">
                  <span className="mt-1 flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-indigo-50 text-indigo-600">
                    <Check className="h-2.5 w-2.5" />
                  </span>
                  <span className="leading-snug">{b}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] font-semibold text-slate-500">
              <div className="flex items-center gap-1.5">
                <span className="inline-flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  {exam.durationMin}p
                </span>
                <span>·</span>
                <span>{exam.questionCount} câu</span>
              </div>
              <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                {meta.practiceCount}
              </span>
            </div>
          </div>
        </div>

        {/* Completion Status Pill + Bottom Action Pill */}
        <div className="flex items-center justify-between gap-2 border-t border-slate-100 bg-slate-50/70 px-4 pl-5 py-3">
          {completed ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
              <CheckCircle2 className="h-3 w-3" />
              Đã hoàn thành
            </span>
          ) : (
            <span className="text-[11px] font-semibold text-slate-400">
              Chưa hoàn thành
            </span>
          )}

          <button
            type="button"
            id={`exam-card-cta-${exam.slug}`}
            onClick={() => setSelectedExamForModal(exam)}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
              locked
                ? 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                : completed
                ? 'bg-slate-900 text-white hover:bg-indigo-600'
                : 'bg-indigo-600 text-white hover:bg-indigo-700'
            }`}
          >
            {locked ? (
              <>
                <Lock className="h-3 w-3" />
                Mở khóa VIP
              </>
            ) : completed ? (
              <>
                Thử lại
                <RotateCcw className="h-3 w-3 transition-transform group-hover:-rotate-45" />
              </>
            ) : (
              <>
                Kiểm tra
                <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
              </>
            )}
          </button>
        </div>
      </article>
    );
  };

  return (
    <div className="relative">
      {/* Floating Left-Edge Quick TOC Drawer (Mục lục) */}
      <div className="fixed left-0 top-1/2 z-40 -translate-y-1/2 hidden xl:block no-print">
        {!tocOpen ? (
          <button
            type="button"
            id="floating-toc-btn"
            onClick={() => setTocOpen(true)}
            title="Mở Mục lục nhanh"
            className="flex flex-col items-center gap-1.5 rounded-r-xl border border-l-0 border-slate-200 bg-white px-2.5 py-3 text-slate-700 shadow-md transition hover:bg-indigo-50 hover:text-indigo-700"
          >
            <List className="h-4 w-4 text-indigo-600" />
            <span className="text-[10px] font-extrabold uppercase tracking-wider [writing-mode:vertical-rl]">
              Mục lục
            </span>
          </button>
        ) : (
          <div
            id="floating-toc-drawer"
            className="ml-2 w-56 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl ring-1 ring-black/5 space-y-2"
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-slate-900">
                <List className="h-3.5 w-3.5 text-indigo-600" />
                Mục lục nhanh
              </span>
              <button
                type="button"
                onClick={() => setTocOpen(false)}
                className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex flex-col gap-1 text-xs font-semibold text-slate-600">
              <button
                type="button"
                onClick={() => scrollToSection('sec-featured')}
                className="rounded-lg px-2.5 py-1.5 text-left hover:bg-indigo-50 hover:text-indigo-700"
              >
                1. Đề Nổi Bật (An Giang V2)
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('sec-ielts')}
                className="rounded-lg px-2.5 py-1.5 text-left hover:bg-indigo-50 hover:text-indigo-700"
              >
                2. IELTS Academic Reading
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('sec-nec')}
                className="rounded-lg px-2.5 py-1.5 text-left hover:bg-indigo-50 hover:text-indigo-700"
              >
                3. HSGQG (NEC) &amp; Chuyên Anh
              </button>
              <button
                type="button"
                onClick={() => {
                  setAccessFilter('free');
                  scrollToSection('sec-free');
                }}
                className="rounded-lg px-2.5 py-1.5 text-left hover:bg-emerald-50 hover:text-emerald-700"
              >
                4. Đề Miễn Phí (Luyện ngay)
              </button>
              <Link
                href="/vocab"
                className="rounded-lg px-2.5 py-1.5 text-left hover:bg-indigo-50 hover:text-indigo-700"
              >
                5. Kho Từ Vựng SRS C1–C2 →
              </Link>
            </div>
          </div>
        )}
      </div>

      {/* 1. SIGNATURE SUBTLE GRAPH-PAPER GRID HERO HEADER */}
      <section
        onMouseMove={handleHeroMouseMove}
        onMouseLeave={() => setHeroSpot((s) => ({ ...s, active: false }))}
        className="hero-grid-paper relative overflow-hidden border-b border-slate-200/80"
      >
        {/* Cursor-following soft indigo/amber radial spotlight glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 transition-opacity duration-300"
          style={{
            opacity: heroSpot.active ? 1 : 0,
            background: `radial-gradient(560px circle at ${heroSpot.x}% ${heroSpot.y}%, rgba(79, 70, 229, 0.11), rgba(245, 158, 11, 0.06) 45%, transparent 72%)`,
          }}
        />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-7 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-center">
            {/* Left Editorial Title + Quote */}
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500">
                <span>Trang chủ</span>
                <span>›</span>
                <span className="font-bold text-indigo-700">Kho Đề Luyện Thi</span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight text-slate-900 leading-[1.2]">
                KHO ĐỀ LUYỆN THI{' '}
                <span className="text-indigo-600">CHUẨN PHÒNG MÁY</span>
              </h1>

              <p className="max-w-2xl text-sm leading-relaxed text-slate-600">
                Trải nghiệm phòng thi 2 bên kéo dãn chuẩn CD-IELTS &amp; HSGQG (NEC): Audio gốc streaming mượt mà, Script song ngữ bấm-là-nghe, Highlight &amp; Ghi chú tự do, và chấm điểm tự động kèm giải thích chi tiết.
              </p>

              {/* Inline Refreshable Academic Quote */}
              <div className="flex items-center gap-2 pt-1 text-xs text-slate-500">
                <span className="italic text-slate-700 font-medium">“{quote.en}”</span>
                <span className="hidden sm:inline text-slate-400">— {quote.vi}</span>
                <button
                  type="button"
                  onClick={() => setQuoteIdx((i) => (i + 1) % MOTIVATIONAL_QUOTES.length)}
                  title="Đổi câu truyền cảm hứng"
                  className="shrink-0 rounded-md p-1 text-slate-400 hover:bg-white hover:text-indigo-600"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Right Floating White Countdown & Target Card + Calendar Popover Toggle */}
            <div className="relative lg:col-span-5">
              <div className="rounded-2xl border border-indigo-200/80 bg-white/95 backdrop-blur-xs p-4 sm:p-5 shadow-lg shadow-indigo-950/5 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-1.5">
                  <div className="flex items-center gap-1" role="tablist" aria-label="Chọn kỳ thi đếm ngược">
                    {EXAM_COUNTDOWNS.map((item) => {
                      const active = item.id === selectedCountdownId;
                      return (
                        <button
                          key={item.id}
                          type="button"
                          id={`countdown-tab-${item.id}`}
                          onClick={() => setSelectedCountdownId(item.id)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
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

                  <button
                    type="button"
                    id="toggle-study-calendar-btn"
                    onClick={() => setCalendarOpen((v) => !v)}
                    className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                      calendarOpen
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                    }`}
                  >
                    <CalendarIcon className="h-3.5 w-3.5 text-indigo-600" />
                    Lịch học
                  </button>
                </div>

                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-xs font-extrabold text-slate-900 truncate">
                      {activeCountdown.fullTitle}
                    </div>
                    <div className="mt-0.5 text-[11px] font-semibold text-indigo-600">
                      {activeCountdown.badge}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    <div className="rounded-xl bg-indigo-50 px-3 py-1.5 text-center ring-1 ring-indigo-100">
                      <div className="font-mono text-xl font-extrabold text-indigo-700 leading-none">
                        {countdownDays}
                      </div>
                      <div className="mt-0.5 text-[9px] font-bold uppercase text-indigo-600">Ngày</div>
                    </div>
                    <div className="rounded-xl bg-amber-50 px-2.5 py-1.5 text-center ring-1 ring-amber-200/70">
                      <div className="font-mono text-xl font-extrabold text-amber-700 leading-none">
                        {String(countdownHours).padStart(2, '0')}
                      </div>
                      <div className="mt-0.5 text-[9px] font-bold uppercase text-amber-700">Giờ</div>
                    </div>
                  </div>
                </div>

                {/* Live Interactive Studio Preview Strip */}
                <div
                  id="hero-studio-preview-strip"
                  className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5 text-[10px] font-bold"
                >
                  <span className="inline-flex items-center gap-1 rounded-full bg-indigo-50 px-2.5 py-1 text-indigo-700 ring-1 ring-indigo-100">
                    <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 animate-pulse" />
                    Audio Script Bấm-Là-Nghe
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-amber-800 ring-1 ring-amber-200/70">
                    <Sparkles className="h-2.5 w-2.5 text-amber-600" />
                    Highlight + Lưu SRS
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-emerald-800 ring-1 ring-emerald-200/70">
                    <Layers className="h-2.5 w-2.5 text-emerald-600" />
                    Kéo Dãn 2 Bên
                  </span>
                </div>
              </div>

              {/* Compact Monthly Study Calendar Popover */}
              {calendarOpen && (
                <div
                  id="study-calendar-popover"
                  className="absolute right-0 top-full z-30 mt-2 w-full sm:w-80 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl ring-1 ring-black/5 space-y-3"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-extrabold text-slate-900">
                      Lịch học Tháng {calendarCursor.month + 1}/{calendarCursor.year}
                    </span>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarCursor((c) =>
                            c.month === 0 ? { year: c.year - 1, month: 11 } : { ...c, month: c.month - 1 }
                          )
                        }
                        className="rounded p-1 text-slate-500 hover:bg-slate-100"
                      >
                        <ChevronLeft className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setCalendarCursor((c) =>
                            c.month === 11 ? { year: c.year + 1, month: 0 } : { ...c, month: c.month + 1 }
                          )
                        }
                        className="rounded p-1 text-slate-500 hover:bg-slate-100"
                      >
                        <ChevronRight className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[10px] font-bold text-slate-400">
                    {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
                      <div key={d}>{d}</div>
                    ))}
                  </div>

                  <div className="grid grid-cols-7 gap-1 text-center text-[11px]">
                    {calendarCells.map((cell, idx) => {
                      if (!cell.day || !cell.iso) return <div key={`empty-${idx}`} />;
                      const hasStudy = activeDatesSet.has(cell.iso);
                      const selected = cell.iso === selectedDayIso;
                      return (
                        <button
                          key={cell.iso}
                          type="button"
                          onClick={() => setSelectedDayIso(cell.iso!)}
                          className={`flex h-7 items-center justify-center rounded-lg font-semibold transition ${
                            selected
                              ? 'bg-indigo-600 text-white'
                              : hasStudy
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          {cell.day}
                        </button>
                      );
                    })}
                  </div>

                  <div className="border-t border-slate-100 pt-2 text-[11px] text-slate-500">
                    Ngày {selectedDayIso}:{' '}
                    <strong className="text-slate-800">
                      {submissionsOnSelectedDay.length} bài nộp
                    </strong>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* MAIN CONTENT CONTAINER */}
      <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 space-y-7">
        {/* 2. AUTO-SAVE RESUME BANNER */}
        {activeDrafts.length > 0 && (
          <section
            id="homepage-resume-banner"
            className="rounded-2xl border-2 border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-emerald-50/60 p-4 shadow-xs space-y-2.5"
          >
            <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-700">
              <PlayCircle className="h-4 w-4 text-indigo-600" />
              Tiếp tục bài thi đang làm dở ({activeDrafts.length})
            </div>
            <div className="space-y-2">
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

        {/* 3. COMPACT FILTER & COLLAPSIBLE 5-METRIC PROGRESS STRIP */}
        <section id="sec-free" className="rounded-2xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            {/* Search Input */}
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm kiếm đề thi, mã đề (IELTS-R02, An Giang, NEC)..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50/70 py-2 pl-9 pr-3 text-xs font-medium text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none"
              />
            </div>

            {/* Segmented Access Pills + Audio Toggle + Progress Toggle */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 text-xs font-bold">
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'free', label: 'Miễn Phí' },
                    { id: 'vip', label: 'Cao Cấp VIP' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAccessFilter(item.id)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      accessFilter === item.id
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => setAudioOnly((v) => !v)}
                className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  audioOnly
                    ? 'border-indigo-600 bg-indigo-50 text-indigo-700'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
                Có Audio
              </button>

              <button
                type="button"
                onClick={() => setProgressExpanded((v) => !v)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-100"
              >
                <Trophy className="h-3.5 w-3.5 text-amber-500" />
                Tiến độ ({submissions.length})
                {progressExpanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
              </button>
            </div>
          </div>

          {/* Category Quick Tabs */}
          <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
            {(['Tất cả', 'HSGQG (NEC)', 'IELTS Academic', 'Chuyên Anh 10', 'Olympic 30/4'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    selectedCategory === cat
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
            <span className="ml-auto text-[11px] font-semibold text-slate-400">
              Hiển thị {filteredExams.length}/{exams.length} đề thi
            </span>
          </div>

          {/* Collapsible 5-Metric Progress Bar */}
          {progressExpanded && (
            <div className="grid grid-cols-2 gap-2.5 border-t border-slate-100 pt-3 sm:grid-cols-5">
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <BookCheck className="h-3.5 w-3.5 text-indigo-600" /> Đã nộp
                </div>
                <div className="mt-1 font-mono text-lg font-extrabold text-slate-900">
                  {submissions.length}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Target className="h-3.5 w-3.5 text-emerald-600" /> Độ chính xác
                </div>
                <div className="mt-1 font-mono text-lg font-extrabold text-emerald-700">
                  {avgPercentage}%
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Flame className="h-3.5 w-3.5 text-amber-500" /> Ngày học
                </div>
                <div className="mt-1 font-mono text-lg font-extrabold text-amber-700">
                  {activeDatesSet.size}
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Sparkles className="h-3.5 w-3.5 text-indigo-600" /> Từ SRS thuộc
                </div>
                <div className="mt-1 font-mono text-lg font-extrabold text-indigo-700">
                  {masteredVocabCount}/12
                </div>
              </div>
              <div className="rounded-xl bg-slate-50 p-3">
                <div className="flex items-center gap-1 text-[11px] font-semibold text-slate-500">
                  <Layers className="h-3.5 w-3.5 text-slate-600" /> Tổng kho đề
                </div>
                <div className="mt-1 font-mono text-lg font-extrabold text-slate-900">
                  {exams.length}
                </div>
              </div>
            </div>
          )}
        </section>

        {/* 4. SECTION 1: FEATURED FLAGSHIP EXAM #1 (AN GIANG 2026-2027 VÒNG 2) */}
        {featuredExam && (
          <section id="sec-featured" className="scroll-mt-24 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900">
                <span className="h-5 w-1.5 rounded-full bg-amber-500" />
                Đề Nổi Bật · Chọn ĐTQG (NEC)
              </h2>
              <span className="text-xs font-semibold text-amber-700">Full 180 Phút · Audio 29:33</span>
            </div>

            <article className="book-card group overflow-hidden rounded-2xl border-2 border-amber-300/90 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 bg-gradient-to-r from-amber-50 via-amber-50/60 to-white px-5 pl-6 py-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded-full bg-rose-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                    HOT
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                    <Crown className="h-3 w-3" />
                    VIP · FULL 4 KỸ NĂNG
                  </span>
                  <span className="rounded-md bg-white/80 px-2 py-0.5 font-mono text-[11px] font-extrabold text-amber-900 ring-1 ring-amber-200">
                    AG-V2 · 2026–2027
                  </span>
                  <span className="text-xs font-bold text-amber-900">
                    {featuredExam.provinceOrSource}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded-full bg-amber-100/90 px-2.5 py-0.5 text-[10px] font-bold text-amber-900">
                    3,450+ lượt luyện
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-800">
                    <Layers className="h-3.5 w-3.5" />
                    105 Câu + 2 Bài Viết · 18.0đ
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12">
                <div className="lg:col-span-7 p-5 pl-6 sm:p-6 sm:pl-7 flex flex-col justify-between space-y-4">
                  <div className="space-y-3">
                    <h3 className="text-lg sm:text-xl font-extrabold text-slate-900 leading-snug">
                      {featuredExam.title}
                    </h3>
                    <ul className="space-y-1.5 text-xs sm:text-[13px] text-slate-600">
                      <li className="flex items-center gap-2">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                        Luyện đề thi thật 180 phút — tăng tốc bứt phá đội tuyển
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                        Giao diện chuẩn phòng thi CBT kéo dãn 2 bên &amp; tự lưu nháp
                      </li>
                      <li className="flex items-center gap-2">
                        <span className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-700">
                          <Check className="h-2.5 w-2.5" />
                        </span>
                        Audio 29:33 streaming mượt mà + Script song ngữ bấm-là-nghe
                      </li>
                    </ul>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <Link
                      href={`/exam/${featuredExam.slug}`}
                      id={`open-featured-exam-${featuredExam.slug}`}
                      className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-extrabold text-white shadow-xs transition hover:bg-indigo-700"
                    >
                      Kiểm tra ngay
                      <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                    {!isVip && (
                      <button
                        type="button"
                        onClick={() => openVipModal('elite', 'vietqr')}
                        className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-bold text-amber-900 hover:bg-amber-100"
                      >
                        <Crown className="h-3.5 w-3.5 text-amber-600" />
                        Mở khóa VietQR / PIN
                      </button>
                    )}
                  </div>
                </div>

                <div className="lg:col-span-5 border-t lg:border-l lg:border-t-0 border-slate-100 bg-[#FAFBFD] p-5 flex flex-col justify-center space-y-2 text-xs">
                  <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                    Cấu trúc điểm chính thức (18.0đ)
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-slate-200/70">
                    <span className="font-bold text-slate-700">I. Listening (Audio 29:33)</span>
                    <span className="font-mono font-extrabold text-indigo-700">5.0đ</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-slate-200/70">
                    <span className="font-bold text-slate-700">II.1 Language in Use</span>
                    <span className="font-mono font-extrabold text-indigo-700">3.0đ</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-slate-200/70">
                    <span className="font-bold text-slate-700">II.2 Reading Comprehension</span>
                    <span className="font-mono font-extrabold text-indigo-700">5.0đ</span>
                  </div>
                  <div className="flex items-center justify-between rounded-xl bg-white px-3.5 py-2.5 ring-1 ring-slate-200/70">
                    <span className="font-bold text-slate-700">III. Writing (Table + Essay)</span>
                    <span className="font-mono font-extrabold text-indigo-700">5.0đ</span>
                  </div>
                </div>
              </div>
            </article>
          </section>
        )}

        {/* 5. SECTION 2: IELTS ACADEMIC READING & WRITING (3-Column Book-Cover Grid) */}
        {ieltsExams.length > 0 && (
          <section id="sec-ielts" className="scroll-mt-24 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900">
                <span className="h-5 w-1.5 rounded-full bg-indigo-600" />
                IELTS Academic Reading &amp; Writing
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                {ieltsExams.length} đề luyện chuẩn phòng máy
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
              {ieltsExams.map((exam, idx) => renderExamBookCard(exam, idx))}
            </div>
          </section>
        )}

        {/* 6. SECTION 3: HSGQG (NEC), CHUYÊN ANH 10 & OLYMPIC 30/4 */}
        {necAndChuyenExams.length > 0 && (
          <section id="sec-nec" className="scroll-mt-24 space-y-3.5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm sm:text-base font-extrabold uppercase tracking-wide text-slate-900">
                <span className="h-5 w-1.5 rounded-full bg-emerald-600" />
                Chuyên Anh 10 · HSGQG (NEC) &amp; Olympic 30/4
              </h2>
              <span className="text-xs font-semibold text-slate-500">
                {necAndChuyenExams.length} đề chuyên sâu B2–C2
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-4">
              {necAndChuyenExams.map((exam, idx) => renderExamBookCard(exam, idx))}
            </div>
          </section>
        )}

        {filteredExams.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
            <p className="text-sm font-bold text-slate-700">
              Không tìm thấy đề thi nào khớp bộ lọc hiện tại.
            </p>
          </div>
        )}
      </div>

      {/* Exam Blueprint Quick-Preview Modal */}
      {previewExam && (
        <div
          id="exam-blueprint-preview-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs"
          onClick={() => setPreviewExam(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="inline-flex items-center gap-1.5 text-[10px] font-extrabold uppercase tracking-wider text-indigo-600">
                  <Eye className="h-3.5 w-3.5" />
                  Xem nhanh cấu trúc đề thi (Blueprint)
                </div>
                <h3 className="mt-1 text-base font-extrabold text-slate-900 leading-snug">
                  {previewExam.title}
                </h3>
                <p className="mt-0.5 text-xs text-slate-500">
                  {previewExam.provinceOrSource} · {previewExam.durationMin} phút · {previewExam.questionCount} câu · {previewExam.level}
                </p>
              </div>
              <button
                type="button"
                id="close-blueprint-preview-btn"
                onClick={() => setPreviewExam(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
              <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Các phần &amp; dạng câu hỏi trong đề
              </div>
              <ul className="space-y-1.5 text-xs font-medium text-slate-700">
                {(
                  EXAM_CODE_MAP[previewExam.slug]?.blueprint || [
                    `${previewExam.questionCount} câu hỏi chuẩn CBT`,
                    `Thời gian quy định: ${previewExam.durationMin} phút`,
                  ]
                ).map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 ring-1 ring-slate-200/70">
                    <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-indigo-50 font-mono text-[10px] font-extrabold text-indigo-700">
                      {idx + 1}
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPreviewExam(null)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-600 hover:bg-slate-50"
              >
                Đóng
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = previewExam;
                  setPreviewExam(null);
                  setSelectedExamForModal(target);
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white shadow-xs hover:bg-indigo-700"
              >
                Vào làm bài ngay
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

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

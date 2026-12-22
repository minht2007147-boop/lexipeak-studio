'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Crown,
  Flame,
  Headphones,
  Search,
  ArrowRight,
  CheckCircle2,
  Lock,
  Layers,
  PlayCircle,
  Trash2,
  X,
  RotateCcw,
  Sparkles,
  Check,
  Eye,
  Columns2,
  Highlighter,
  Save,
  Bot,
  FileDown,
  ChevronDown,
  Award,
} from 'lucide-react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase-client';
import { useAuth } from '@/context/AuthContext';
import { useSiteTheme } from '@/context/ThemeContext';
import { ALL_SEED_SUMMARIES } from '@/lib/seed';
import { clearExamDraft, ExamDraft, listAllExamDrafts } from '@/lib/exam-draft';
import { ExamCategory, ExamSubmission, ExamSummary, VocabProgress } from '@/types/exam';
import { ExamStartModal } from './ExamStartModal';
import { InteractiveFannedDeck } from './InteractiveFannedDeck';

const PRESTIGE_PILLS = [
  'IELTS Academic',
  'HSG Quốc Gia (NEC)',
  'Chuyên Lê Hồng Phong',
  'Phổ Thông Năng Khiếu',
  'HN-Ams',
  'Sở GD&ĐT An Giang',
  'Audio 206 Stream',
  'AI Examiner 8.5+',
  'Olympic 30/4',
];

const EXAM_COUNTDOWNS = [
  {
    id: 'nec',
    label: 'HSG QUỐC GIA',
    categoryFilter: 'HSGQG (NEC)' as const,
    targetMonthDay: [0, 5],
    accent: 'amber',
  },
  {
    id: 'chuyen10',
    label: 'CHUYÊN ANH 10',
    categoryFilter: 'Chuyên Anh 10' as const,
    targetMonthDay: [5, 6],
    accent: 'emerald',
  },
  {
    id: 'ielts',
    label: 'IELTS ACADEMIC',
    categoryFilter: 'IELTS Academic' as const,
    targetMonthDay: [2, 15],
    accent: 'sky',
    staticStatus: 'Thi Thật',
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
  'de-chon-dtqg-an-giang-2026-2027-vong-2': {
    code: 'NEC · AG-V2',
    series: 'GOLD SOVEREIGN EDITION',
    difficultyDots: 5,
    practiceCount: '3,450+ lượt luyện',
    bullets: [
      'Luyện đề thi thật 180 phút — 4 kỹ năng trọn vẹn',
      'Audio 29:33 streaming 206 + Script bấm-là-nghe',
      '105 câu hỏi + 2 bài viết chuẩn chấm NEC 18.0đ',
    ],
    blueprint: [
      'Section I: Listening (Q1–35 · Audio 29:33 · 5.0đ)',
      'Section II.1: Language in Use (Q36–55 · 3.0đ)',
      'Section II.2: Reading Comprehension (Q56–105 · 5.0đ)',
      'Section III: Writing Table + Essay (5.0đ)',
    ],
  },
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

function getDaysUntil(month: number, day: number): number {
  const diff = Math.max(0, getNextTargetDate(month, day).getTime() - Date.now());
  return Math.floor(diff / 86400000);
}

/* Custom Inline SVG Embossed Hardcover Book Cover for Top #1/#2/#3 Bento Cards */
function EmbossedHardcoverSvg({
  variant,
  code,
  subtitle,
}: {
  variant: 'gold' | 'sapphire' | 'emerald';
  code: string;
  subtitle: string;
}) {
  const colors =
    variant === 'gold'
      ? { bg1: '#2F1F09', bg2: '#15100A', foil: '#FBBF24', glow: 'rgba(251,191,36,0.28)' }
      : variant === 'sapphire'
      ? { bg1: '#0F2758', bg2: '#09132B', foil: '#60A5FA', glow: 'rgba(96,165,250,0.28)' }
      : { bg1: '#09342A', bg2: '#081817', foil: '#34D399', glow: 'rgba(52,211,153,0.28)' };

  return (
    <svg
      viewBox="0 0 180 210"
      className="h-36 w-auto drop-shadow-2xl transition-transform duration-300 group-hover:scale-105 group-hover:-rotate-1"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id={`book-bg-${variant}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={colors.bg1} />
          <stop offset="100%" stopColor={colors.bg2} />
        </linearGradient>
      </defs>
      {/* Book body */}
      <rect x="14" y="8" width="152" height="194" rx="14" fill={`url(#book-bg-${variant})`} stroke={colors.foil} strokeOpacity="0.55" strokeWidth="1.5" />
      {/* Spine crease */}
      <rect x="14" y="8" width="14" height="194" rx="6" fill="#000000" fillOpacity="0.35" />
      <line x1="30" y1="10" x2="30" y2="200" stroke={colors.foil} strokeOpacity="0.35" strokeWidth="1" />
      {/* Inner foil frame */}
      <rect x="38" y="20" width="116" height="170" rx="8" fill="none" stroke={colors.foil} strokeOpacity="0.35" strokeWidth="1" strokeDasharray="3 2" />
      {/* Crest emblem */}
      <circle cx="96" cy="72" r="24" fill={colors.glow} stroke={colors.foil} strokeWidth="1.2" />
      <path d="M96 56L108 63V75C108 82 103 87 96 90C89 87 84 82 84 75V63L96 56Z" fill="none" stroke={colors.foil} strokeWidth="1.6" />
      <path d="M91 73L94.5 76.5L102 68.5" fill="none" stroke={colors.foil} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      {/* Embossed code & subtitle */}
      <text x="96" y="126" textAnchor="middle" fill="#FFFFFF" fontSize="14" fontWeight="800" fontFamily="JetBrains Mono, monospace">
        {code}
      </text>
      <text x="96" y="146" textAnchor="middle" fill={colors.foil} fontSize="8.5" fontWeight="700" fontFamily="Be Vietnam Pro, sans-serif">
        {subtitle}
      </text>
      <line x1="66" y1="162" x2="126" y2="162" stroke={colors.foil} strokeOpacity="0.45" strokeWidth="1" />
      <text x="96" y="176" textAnchor="middle" fill="#CBD5E1" fontSize="7.5" fontWeight="600" fontFamily="JetBrains Mono, monospace">
        LEXIPEAK EDITION
      </text>
    </svg>
  );
}

function MiniGlowingRing({
  percentage,
  color,
  valueText,
  label,
  isObsidian,
}: {
  percentage: number;
  color: string;
  valueText: string;
  label: string;
  isObsidian: boolean;
}) {
  const size = 60;
  const stroke = 5;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const clamped = Math.max(4, Math.min(100, percentage));
  const offset = circ - (clamped / 100) * circ;

  return (
    <div className="flex flex-col items-center text-center">
      <div className="relative flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={isObsidian ? 'rgba(255,255,255,0.1)' : '#E2E8F0'}
            strokeWidth={stroke}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={color}
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circ}
            strokeDashoffset={offset}
            style={{ filter: isObsidian ? `drop-shadow(0 0 6px ${color})` : undefined }}
          />
        </svg>
        <span
          className={`absolute font-mono text-[11px] font-extrabold ${
            isObsidian ? 'text-white' : 'text-slate-900'
          }`}
        >
          {valueText}
        </span>
      </div>
      <span
        className={`mt-1.5 text-[10px] font-bold leading-tight ${
          isObsidian ? 'text-slate-300' : 'text-slate-600'
        }`}
      >
        {label}
      </span>
    </div>
  );
}

const CAPABILITY_TILES = [
  {
    id: 'split-screen',
    label: 'Kéo Dãn Màn Hình 2 Bên',
    tip: 'Kéo thanh chia đôi mượt mà từ 22%–78% chuẩn CD-IELTS.',
    href: '/exam/ielts-reading-texting-the-television?mode=practice',
    icon: Columns2,
    color: 'text-indigo-400',
  },
  {
    id: 'highlight-note',
    label: 'Bôi Đen Highlight & Note',
    tip: 'Bôi đen bất kỳ cụm từ nào ở cả 2 bên để tô màu, ghi chú & + Lưu SRS.',
    href: '/exam/ielts-reading-texting-the-television?mode=practice',
    icon: Highlighter,
    color: 'text-amber-400',
  },
  {
    id: 'audio-206',
    label: 'Audio 206 Stream Tức Thì',
    tip: 'Phát trực tiếp Audio 29:33 siêu mượt + Script song ngữ bấm-là-nghe.',
    href: '/exam/de-chon-dtqg-an-giang-2026-2027-vong-2',
    icon: Headphones,
    color: 'text-sky-400',
  },
  {
    id: 'auto-save',
    label: 'Auto-Save Chống Mất Bài',
    tip: 'Tự động lưu nháp & đồng hồ liên tục — tải lại trang không mất 1 chữ.',
    href: '/exam/ielts-reading-texting-the-television',
    icon: Save,
    color: 'text-emerald-400',
  },
  {
    id: 'ai-examiner',
    label: 'AI Chấm Viết & Dẫn Chứng',
    tip: 'Chấm Writing 4 tiêu chí kèm bài mẫu Band 8.5+ và dẫn chứng từng câu.',
    href: '/exam/ielts-writing-ai',
    icon: Bot,
    color: 'text-violet-400',
  },
  {
    id: 'pdf-report',
    label: 'Xuất Phiếu Điểm PDF',
    tip: 'Xuất Phiếu Kết Quả Đánh Giá LexiPeak chuẩn A4 ngay sau khi nộp bài.',
    href: '/history',
    icon: FileDown,
    color: 'text-rose-400',
  },
];

export function HomeStudioClient() {
  const { user, isVip, openVipModal, signInWithGoogle } = useAuth();
  const { isObsidian } = useSiteTheme();

  const [exams, setExams] = useState<ExamSummary[]>(ALL_SEED_SUMMARIES);
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);
  const [vocabProgress, setVocabProgress] = useState<VocabProgress[]>([]);

  // Filters, Active Goal, Capability Tip & Modals
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<'Tất cả' | ExamCategory>('Tất cả');
  const [accessFilter, setAccessFilter] = useState<'all' | 'free' | 'vip'>('all');
  const [audioOnly, setAudioOnly] = useState(false);
  const [activeGoalId, setActiveGoalId] = useState<string>('nec');
  const [activeCapTip, setActiveCapTip] = useState<string | null>(null);
  const [selectedExamForModal, setSelectedExamForModal] = useState<ExamSummary | null>(null);
  const [previewExam, setPreviewExam] = useState<ExamSummary | null>(null);
  const [activeDrafts, setActiveDrafts] = useState<ExamDraft[]>([]);
  const [signingIn, setSigningIn] = useState(false);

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

  const avgPercentage = useMemo(() => {
    if (submissions.length === 0) return 0;
    const sum = submissions.reduce((acc, s) => acc + (s.percentage || 0), 0);
    return Math.round(sum / submissions.length);
  }, [submissions]);

  const completedUniqueCount = useMemo(() => {
    return new Set(submissions.map((s) => s.examSlug)).size;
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

  const top1Exam =
    exams.find((e) => e.slug === 'de-chon-dtqg-an-giang-2026-2027-vong-2') || exams[0];
  const top2Exam =
    exams.find((e) => e.slug === 'ielts-reading-texting-the-television') || exams[1];
  const top3Exam =
    exams.find((e) => e.slug === 'chuyen-anh-tphcm') ||
    exams.find((e) => e.slug === 'hsgqg-nec-c2-mini') ||
    exams[2];

  const formatDraftTime = (sec: number) => {
    const s = Math.max(0, Math.floor(sec));
    const hh = Math.floor(s / 3600);
    const mm = Math.floor((s % 3600) / 60);
    const ss = s % 60;
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  };

  const handleGoogleGatewaySignIn = async () => {
    setSigningIn(true);
    try {
      await signInWithGoogle();
    } finally {
      setSigningIn(false);
    }
  };

  const handleGoalTileClick = (goal: (typeof EXAM_COUNTDOWNS)[number]) => {
    setActiveGoalId(goal.id);
    setSelectedCategory(goal.categoryFilter);
    setAccessFilter('all');
    document.getElementById('sec-catalog')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative">
      {/* 1. CENTERPIECE HERO: INTERACTIVE 3D FANNED DECK + PRESTIGE MARQUEE + GLASSMORPHIC SIGN-IN GATEWAY */}
      <section className="relative mx-auto max-w-7xl px-4 pt-8 pb-6 sm:px-6 lg:px-8 space-y-6">
        <div className="mx-auto max-w-3xl text-center space-y-3">
          <div
            className={`inline-flex items-center gap-2 rounded-full border px-3.5 py-1 text-[10px] sm:text-[11px] font-extrabold uppercase tracking-[0.14em] ${
              isObsidian
                ? 'border-amber-400/35 bg-amber-500/10 text-amber-300 shadow-sm shadow-amber-500/10'
                : 'border-indigo-200 bg-indigo-50 text-indigo-700'
            }`}
          >
            <span>✦</span>
            <span>HỆ THỐNG LUYỆN THI CHUẨN PHÒNG MÁY CHÍNH THỨC · IELTS &amp; HSG QUỐC GIA</span>
            <span>✦</span>
          </div>

          <h1
            className={`text-3xl sm:text-4xl lg:text-[44px] font-extrabold tracking-tight leading-[1.15] ${
              isObsidian
                ? 'bg-gradient-to-b from-white via-white to-indigo-200 bg-clip-text text-transparent'
                : 'text-slate-900'
            }`}
          >
            KHO ĐỀ LUYỆN THI CHUẨN PHÒNG MÁY
          </h1>

          <p
            className={`mx-auto max-w-2xl text-sm sm:text-[15px] leading-relaxed ${
              isObsidian ? 'text-slate-300' : 'text-slate-600'
            }`}
          >
            Luyện đề thực chiến IELTS Academic, HSG Quốc Gia &amp; Chuyên Anh 10 với trải nghiệm chuẩn CD-IELTS: màn hình kéo dãn 2 bên, Audio 206 streaming &amp; Script song ngữ bấm-là-nghe.
          </p>
        </div>

        {/* Centerpiece 3D Fanned Hardcover Exam Deck */}
        <InteractiveFannedDeck isObsidian={isObsidian} />

        {/* Infinite Prestige Marquee Strip (CSS mask-image fade) */}
        <div
          id="prestige-marquee-strip"
          className="prestige-marquee-mask overflow-hidden py-2"
        >
          <div className="marquee-track-slow items-center gap-3">
            {[...PRESTIGE_PILLS, ...PRESTIGE_PILLS].map((pill, idx) => (
              <span
                key={idx}
                className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-xs font-bold whitespace-nowrap ${
                  isObsidian
                    ? 'border-white/12 bg-white/[0.04] text-slate-200 backdrop-blur-md'
                    : 'border-slate-200 bg-white text-slate-700 shadow-2xs'
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-amber-400" />
                {pill}
              </span>
            ))}
          </div>
        </div>

        {/* Sleek Glassmorphic 1-Click Sign-In Gateway (When Logged Out) OR Auto-Save Resume Banner */}
        {!user ? (
          <div
            id="glassmorphic-signin-gateway"
            className={`mx-auto max-w-xl rounded-2xl border p-5 sm:p-6 text-center space-y-3.5 transition ${
              isObsidian
                ? 'obsidian-glass shadow-2xl shadow-indigo-950/50'
                : 'border-indigo-200 bg-white shadow-md'
            }`}
          >
            <div className="space-y-1">
              <h2
                className={`text-base sm:text-lg font-extrabold ${
                  isObsidian ? 'text-white' : 'text-slate-900'
                }`}
              >
                Đăng nhập vào LexiPeak Studio
              </h2>
              <p className={`text-xs leading-relaxed ${isObsidian ? 'text-slate-300' : 'text-slate-600'}`}>
                Dùng tài khoản Google để đồng bộ điểm số, mở khóa Streak, lưu từ vựng SRS &amp; làm đề VIP.
              </p>
            </div>

            <div className="flex flex-col items-center gap-2.5">
              <button
                type="button"
                id="gateway-google-signin-btn"
                disabled={signingIn}
                onClick={handleGoogleGatewaySignIn}
                className={`inline-flex w-full sm:w-auto items-center justify-center gap-2.5 rounded-full px-6 py-2.5 text-sm font-extrabold transition ${
                  isObsidian
                    ? 'bg-white text-slate-950 shadow-lg shadow-white/15 hover:bg-indigo-50'
                    : 'bg-indigo-600 text-white shadow-sm hover:bg-indigo-700'
                }`}
              >
                <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6v3h3.9c2.3-2.1 3.5-5.2 3.5-8.8z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 24c3.2 0 6-1.1 8-2.9l-3.9-3c-1.1.7-2.5 1.2-4.1 1.2-3.2 0-5.9-2.1-6.8-5H1.2v3.1C3.2 21.3 7.3 24 12 24z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.2 14.3c-.2-.7-.4-1.5-.4-2.3s.1-1.6.4-2.3V6.6H1.2C.4 8.2 0 10.1 0 12s.4 3.8 1.2 5.4l4-3.1z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 4.8c1.8 0 3.4.6 4.6 1.8l3.5-3.5C18 1.1 15.2 0 12 0 7.3 0 3.2 2.7 1.2 6.6l4 3.1c.9-2.9 3.6-4.9 6.8-4.9z"
                  />
                </svg>
                {signingIn ? 'Đang kết nối Google...' : 'Đăng nhập bằng Google'}
              </button>

              <button
                type="button"
                id="gateway-explore-free-btn"
                onClick={() => {
                  setAccessFilter('free');
                  document.getElementById('sec-catalog')?.scrollIntoView({ behavior: 'smooth' });
                }}
                className={`inline-flex items-center gap-1 text-xs font-semibold transition ${
                  isObsidian ? 'text-indigo-300 hover:text-white' : 'text-indigo-600 hover:text-indigo-800'
                }`}
              >
                Hoặc khám phá ngay kho đề Miễn phí
                <ChevronDown className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        ) : activeDrafts.length > 0 ? (
          <section
            id="homepage-resume-banner"
            className={`mx-auto max-w-4xl rounded-2xl border p-4 space-y-2.5 ${
              isObsidian
                ? 'border-indigo-400/35 bg-indigo-500/10 backdrop-blur-md'
                : 'border-indigo-200 bg-gradient-to-r from-indigo-50 via-white to-emerald-50/60'
            }`}
          >
            <div className={`flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider ${isObsidian ? 'text-indigo-300' : 'text-indigo-700'}`}>
              <PlayCircle className="h-4 w-4" />
              Tiếp tục bài thi đang làm dở ({activeDrafts.length})
            </div>
            <div className="space-y-2">
              {activeDrafts.slice(0, 2).map((draft) => (
                <div
                  key={draft.slug}
                  className={`flex flex-col justify-between gap-3 rounded-xl border px-4 py-3 sm:flex-row sm:items-center ${
                    isObsidian
                      ? 'border-white/10 bg-[#0D1426]/90 text-white'
                      : 'border-indigo-100 bg-white text-slate-900'
                  }`}
                >
                  <div className="min-w-0 space-y-1">
                    <div className="truncate text-sm font-extrabold">{draft.title}</div>
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="rounded-md bg-indigo-500/20 px-2 py-0.5 font-mono font-bold text-indigo-300">
                        Đã làm: {draft.answeredCount}/{draft.totalCount || '?'} câu
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-md bg-amber-500/20 px-2 py-0.5 font-mono font-bold text-amber-300">
                        <Clock className="h-3 w-3" />
                        Còn lại: {formatDraftTime(draft.remainingSec)}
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
                      className="inline-flex items-center gap-1 rounded-lg border border-white/15 px-3 py-2 text-xs font-bold text-slate-300 hover:bg-rose-500/20 hover:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Xóa nháp
                    </button>
                    <Link
                      href={`/exam/${draft.slug}`}
                      id={`resume-draft-btn-${draft.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-500"
                    >
                      Làm tiếp ngay
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>
        ) : null}
      </section>

      {/* 2. LUXURY BENTO SHOWCASE & COMMAND CENTER GRID (xl:grid-cols-12) */}
      <section
        id="bento-command-center"
        className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-5 xl:grid-cols-12 items-start">
          {/* LEFT 9 COLUMNS: TOP 3 EMBOSSED HARDCOVER SHOWCASE CARDS (#1, #2, #3) */}
          <div className="xl:col-span-9 space-y-5">
            {/* Card #1: Gold Foil Aura — An Giang 2026-2027 Vòng 2 */}
            {top1Exam && (
              <article
                id="bento-card-1"
                className={`book-card group relative overflow-hidden rounded-3xl border-2 p-5 sm:p-6 transition ${
                  isObsidian
                    ? 'border-amber-400/55 bg-gradient-to-br from-[#21180B]/95 via-[#131424]/95 to-[#0B1020]/95 text-white shadow-2xl shadow-amber-950/30'
                    : 'border-amber-300 bg-gradient-to-br from-amber-50/90 via-white to-white text-slate-900 shadow-md'
                }`}
              >
                <div className="grid grid-cols-1 gap-5 md:grid-cols-12 md:items-center">
                  {/* Inline SVG Embossed Hardcover */}
                  <div className="md:col-span-4 flex flex-col items-center justify-center relative">
                    <span className="absolute left-0 top-0 inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-300 to-amber-500 px-2.5 py-0.5 font-mono text-xs font-extrabold text-slate-950 shadow-md">
                      #1
                    </span>
                    <EmbossedHardcoverSvg
                      variant="gold"
                      code="AG-V2"
                      subtitle="HSG QUỐC GIA 2026–2027"
                    />
                  </div>

                  {/* Details & Gold CTA */}
                  <div className="md:col-span-8 space-y-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-white">
                        🔥 HOT · THI THẬT
                      </span>
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 px-2.5 py-0.5 text-[10px] font-extrabold uppercase text-amber-300 ring-1 ring-amber-400/40">
                        <Crown className="h-3 w-3" />
                        VIP · 4 KỸ NĂNG
                      </span>
                      <span className={`font-mono text-[11px] font-bold ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
                        3,450+ lượt luyện
                      </span>
                    </div>

                    <div>
                      <h2 className="text-xl sm:text-2xl font-extrabold leading-snug">
                        {top1Exam.title}
                      </h2>
                      <p className={`mt-1 text-xs sm:text-sm ${isObsidian ? 'text-slate-300' : 'text-slate-600'}`}>
                        {top1Exam.provinceOrSource} · Trọn bộ 4 phần thi chuẩn phòng máy kèm Audio gốc 29:33 và Script song ngữ bấm-là-nghe.
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
                      <span className={`rounded-lg px-2.5 py-1 font-mono ${isObsidian ? 'bg-white/10 text-amber-200' : 'bg-amber-100 text-amber-900'}`}>
                        180 Phút
                      </span>
                      <span className={`rounded-lg px-2.5 py-1 font-mono ${isObsidian ? 'bg-white/10 text-indigo-200' : 'bg-indigo-50 text-indigo-800'}`}>
                        105 Câu Hỏi
                      </span>
                      <span className={`rounded-lg px-2.5 py-1 font-mono ${isObsidian ? 'bg-white/10 text-emerald-200' : 'bg-emerald-50 text-emerald-800'}`}>
                        Audio 29:32
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-1">
                      <Link
                        href={`/exam/${top1Exam.slug}`}
                        id={`open-featured-exam-${top1Exam.slug}`}
                        className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-amber-300 via-amber-400 to-amber-500 px-6 py-2.5 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/25 transition hover:brightness-105"
                      >
                        Bắt Đầu Làm Bài
                        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                      </Link>
                      <button
                        type="button"
                        id={`quick-preview-${top1Exam.slug}`}
                        onClick={() => setPreviewExam(top1Exam)}
                        className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-2.5 text-xs font-bold transition ${
                          isObsidian
                            ? 'border-white/15 bg-white/[0.05] text-slate-200 hover:bg-white/10'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                        Xem cấu trúc
                      </button>
                      {!isVip && (
                        <button
                          type="button"
                          onClick={() => openVipModal('elite', 'vietqr')}
                          className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-4 py-2.5 text-xs font-bold text-amber-300 hover:bg-amber-500/25"
                        >
                          <Crown className="h-3.5 w-3.5" />
                          Mở khóa VIP
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              </article>
            )}

            {/* Cards #2 (Sapphire) & #3 (Emerald) Side-by-Side */}
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {top2Exam && (
                <article
                  id="bento-card-2"
                  className={`book-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-5 transition ${
                    isObsidian
                      ? 'border-sky-400/40 bg-gradient-to-br from-[#0D1E42]/90 via-[#0E152B]/95 to-[#090E1C]/95 text-white shadow-xl'
                      : 'border-sky-200 bg-white text-slate-900 shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="relative shrink-0">
                      <span className="absolute -left-1 -top-1 z-10 rounded-full bg-sky-500 px-2 py-0.5 font-mono text-[10px] font-extrabold text-white shadow">
                        #2
                      </span>
                      <EmbossedHardcoverSvg
                        variant="sapphire"
                        code="IELTS-R02"
                        subtitle="ACADEMIC PASSAGE 3"
                      />
                    </div>
                    <div className="min-w-0 space-y-2">
                      <span className="inline-block rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300 ring-1 ring-emerald-400/40">
                        MIỄN PHÍ · CBT
                      </span>
                      <h3 className="text-base font-extrabold leading-snug line-clamp-2">
                        {top2Exam.title}
                      </h3>
                      <div className="flex flex-wrap gap-1.5 font-mono text-[11px] font-bold">
                        <span className={`rounded px-2 py-0.5 ${isObsidian ? 'bg-white/10 text-sky-200' : 'bg-sky-50 text-sky-800'}`}>
                          20 Phút
                        </span>
                        <span className={`rounded px-2 py-0.5 ${isObsidian ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>
                          13 Câu Thực Hành
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5">
                    <button
                      type="button"
                      id={`quick-preview-${top2Exam.slug}`}
                      onClick={() => setPreviewExam(top2Exam)}
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        isObsidian ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-indigo-700'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Xem nhanh
                    </button>
                    <Link
                      href={`/exam/${top2Exam.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-sky-500/20 px-4 py-2 text-xs font-extrabold text-sky-200 ring-1 ring-sky-400/50 transition hover:bg-sky-500 hover:text-white"
                    >
                      Bắt Đầu
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </article>
              )}

              {top3Exam && (
                <article
                  id="bento-card-3"
                  className={`book-card group relative flex flex-col justify-between overflow-hidden rounded-3xl border p-5 transition ${
                    isObsidian
                      ? 'border-emerald-400/40 bg-gradient-to-br from-[#092922]/90 via-[#0C1821]/95 to-[#090F1A]/95 text-white shadow-xl'
                      : 'border-emerald-200 bg-white text-slate-900 shadow-sm'
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <div className="relative shrink-0">
                      <span className="absolute -left-1 -top-1 z-10 rounded-full bg-emerald-500 px-2 py-0.5 font-mono text-[10px] font-extrabold text-slate-950 shadow">
                        #3
                      </span>
                      <EmbossedHardcoverSvg
                        variant="emerald"
                        code="CA-HCM"
                        subtitle="CHUYÊN ANH 10 · NEC"
                      />
                    </div>
                    <div className="min-w-0 space-y-2">
                      <span className="inline-block rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300 ring-1 ring-emerald-400/40">
                        MIỄN PHÍ · B2–C2
                      </span>
                      <h3 className="text-base font-extrabold leading-snug line-clamp-2">
                        {top3Exam.title}
                      </h3>
                      <div className="flex flex-wrap gap-1.5 font-mono text-[11px] font-bold">
                        <span className={`rounded px-2 py-0.5 ${isObsidian ? 'bg-white/10 text-emerald-200' : 'bg-emerald-50 text-emerald-800'}`}>
                          {top3Exam.durationMin} Phút
                        </span>
                        <span className={`rounded px-2 py-0.5 ${isObsidian ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-700'}`}>
                          {top3Exam.questionCount} Câu Hỏi
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3.5">
                    <button
                      type="button"
                      id={`quick-preview-${top3Exam.slug}`}
                      onClick={() => setPreviewExam(top3Exam)}
                      className={`inline-flex items-center gap-1 text-xs font-bold ${
                        isObsidian ? 'text-slate-300 hover:text-white' : 'text-slate-600 hover:text-indigo-700'
                      }`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                      Xem nhanh
                    </button>
                    <Link
                      href={`/exam/${top3Exam.slug}`}
                      className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/20 px-4 py-2 text-xs font-extrabold text-emerald-200 ring-1 ring-emerald-400/50 transition hover:bg-emerald-500 hover:text-slate-950"
                    >
                      Bắt Đầu
                      <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </article>
              )}
            </div>
          </div>

          {/* RIGHT 3 COLUMNS: LIVE BENTO COMMAND CENTER */}
          <aside className="xl:col-span-3 space-y-4">
            {/* Widget 1: Lịch Thi & Đếm Ngược (3 clickable neon tiles) */}
            <div
              id="bento-widget-countdown"
              className={`rounded-2xl border p-4 space-y-2.5 ${
                isObsidian ? 'obsidian-glass' : 'border-slate-200 bg-white shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${isObsidian ? 'text-slate-300' : 'text-slate-500'}`}>
                  Lịch Thi &amp; Đếm Ngược
                </span>
                <Flame className="h-3.5 w-3.5 text-amber-400" />
              </div>

              <div className="space-y-2">
                {EXAM_COUNTDOWNS.map((item) => {
                  const days = getDaysUntil(item.targetMonthDay[0], item.targetMonthDay[1]);
                  const active = activeGoalId === item.id;
                  const accentStyles =
                    item.accent === 'amber'
                      ? isObsidian
                        ? 'border-amber-400/35 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                        : 'border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100'
                      : item.accent === 'emerald'
                      ? isObsidian
                        ? 'border-emerald-400/35 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                        : 'border-emerald-200 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                      : isObsidian
                      ? 'border-sky-400/35 bg-sky-500/10 text-sky-200 hover:bg-sky-500/20'
                      : 'border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100';

                  return (
                    <button
                      key={item.id}
                      type="button"
                      id={`bento-goal-${item.id}`}
                      onClick={() => handleGoalTileClick(item)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-left transition ${accentStyles} ${
                        active ? 'ring-2 ring-white/30' : ''
                      }`}
                    >
                      <span className="text-[11px] font-extrabold tracking-wide">{item.label}</span>
                      <span className="font-mono text-xs font-extrabold">
                        {item.staticStatus || `Còn ${days} ngày`}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Widget 2: Tiến Độ Học Tập (3 Glowing Circular SVG Rings) */}
            <div
              id="bento-widget-progress"
              className={`rounded-2xl border p-4 space-y-3 ${
                isObsidian ? 'obsidian-glass' : 'border-slate-200 bg-white shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${isObsidian ? 'text-slate-300' : 'text-slate-500'}`}>
                  Tiến Độ Học Tập
                </span>
                <Award className="h-3.5 w-3.5 text-indigo-400" />
              </div>

              <div className="grid grid-cols-3 gap-2">
                <MiniGlowingRing
                  percentage={avgPercentage}
                  color="#10B981"
                  valueText={`${avgPercentage}%`}
                  label="Chính xác"
                  isObsidian={isObsidian}
                />
                <MiniGlowingRing
                  percentage={(completedUniqueCount / Math.max(1, exams.length)) * 100}
                  color="#6366F1"
                  valueText={`${completedUniqueCount}/${exams.length}`}
                  label="Hoàn thành"
                  isObsidian={isObsidian}
                />
                <MiniGlowingRing
                  percentage={(masteredVocabCount / 12) * 100}
                  color="#F59E0B"
                  valueText={`${masteredVocabCount} từ`}
                  label="Từ SRS"
                  isObsidian={isObsidian}
                />
              </div>
            </div>

            {/* Widget 3: 6 Interactive Capability Tiles (2x3 Bento Grid) */}
            <div
              id="bento-widget-capabilities"
              className={`rounded-2xl border p-4 space-y-2.5 ${
                isObsidian ? 'obsidian-glass' : 'border-slate-200 bg-white shadow-sm'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className={`text-[11px] font-extrabold uppercase tracking-wider ${isObsidian ? 'text-slate-300' : 'text-slate-500'}`}>
                  Công Nghệ Phòng Thi
                </span>
                <Sparkles className="h-3.5 w-3.5 text-amber-400" />
              </div>

              <div className="grid grid-cols-2 gap-2">
                {CAPABILITY_TILES.map((cap) => {
                  const Icon = cap.icon;
                  return (
                    <Link
                      key={cap.id}
                      href={cap.href}
                      onMouseEnter={() => setActiveCapTip(cap.tip)}
                      onFocus={() => setActiveCapTip(cap.tip)}
                      className={`group flex flex-col gap-1.5 rounded-xl border p-2.5 text-left transition ${
                        isObsidian
                          ? 'border-white/10 bg-white/[0.03] text-slate-200 hover:border-indigo-400/50 hover:bg-indigo-500/10'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/60'
                      }`}
                    >
                      <Icon className={`h-4 w-4 ${cap.color}`} />
                      <span className="text-[10px] font-bold leading-tight">{cap.label}</span>
                    </Link>
                  );
                })}
              </div>

              {activeCapTip && (
                <div
                  className={`rounded-lg px-2.5 py-2 text-[10px] font-medium leading-snug ${
                    isObsidian ? 'bg-indigo-500/15 text-indigo-200' : 'bg-indigo-50 text-indigo-800'
                  }`}
                >
                  {activeCapTip}
                </div>
              )}
            </div>
          </aside>
        </div>
      </section>

      {/* 3. FULL FILTERABLE CATALOG SECTION (ALL 8 EXAMS) */}
      <section
        id="sec-catalog"
        className="mx-auto max-w-7xl scroll-mt-20 px-4 pt-4 pb-12 sm:px-6 lg:px-8 space-y-5"
      >
        {/* Obsidian Glass Search & Filter Bar */}
        <div
          className={`rounded-2xl border p-4 space-y-3 ${
            isObsidian ? 'obsidian-glass' : 'border-slate-200 bg-white shadow-2xs'
          }`}
        >
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="homepage-search-input"
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Tìm kiếm đề thi, mã đề (AG-V2, IELTS-R02, NEC)..."
                className={`w-full rounded-xl border py-2 pl-9 pr-3 text-xs font-medium focus:outline-none ${
                  isObsidian
                    ? 'border-white/15 bg-white/[0.05] text-white placeholder:text-slate-400 focus:border-indigo-400'
                    : 'border-slate-200 bg-slate-50 text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white'
                }`}
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div
                className={`inline-flex rounded-xl border p-0.5 text-xs font-bold ${
                  isObsidian ? 'border-white/12 bg-white/[0.04]' : 'border-slate-200 bg-slate-50'
                }`}
              >
                {(
                  [
                    { id: 'all', label: 'Tất cả' },
                    { id: 'free', label: 'Miễn Phí' },
                    { id: 'vip', label: 'VIP' },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setAccessFilter(item.id)}
                    className={`rounded-lg px-3 py-1.5 transition ${
                      accessFilter === item.id
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : isObsidian
                        ? 'text-slate-300 hover:text-white'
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
                    ? 'border-amber-400/60 bg-amber-500/20 text-amber-300'
                    : isObsidian
                    ? 'border-white/12 bg-white/[0.04] text-slate-300 hover:text-white'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
                Có Audio
              </button>
            </div>
          </div>

          <div
            className={`flex flex-wrap items-center gap-1.5 border-t pt-2.5 ${
              isObsidian ? 'border-white/10' : 'border-slate-100'
            }`}
          >
            {(['Tất cả', 'HSGQG (NEC)', 'IELTS Academic', 'Chuyên Anh 10', 'Olympic 30/4'] as const).map(
              (cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setSelectedCategory(cat)}
                  className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                    selectedCategory === cat
                      ? isObsidian
                        ? 'bg-white text-slate-950'
                        : 'bg-slate-900 text-white'
                      : isObsidian
                      ? 'bg-white/[0.06] text-slate-300 hover:bg-white/12'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat}
                </button>
              )
            )}
            <span className={`ml-auto text-[11px] font-semibold ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
              Hiển thị {filteredExams.length}/{exams.length} đề thi
            </span>
          </div>
        </div>

        {/* All Filtered Exams Grid (4-column responsive) */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {filteredExams.map((exam, idx) => {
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

            return (
              <article
                key={`${exam.slug}-${selectedCategory}-${accessFilter}-${audioOnly}`}
                style={{ animationDelay: `${Math.min(idx * 45, 240)}ms` }}
                className={`book-card stagger-fade-up group flex flex-col justify-between overflow-hidden rounded-2xl border transition ${
                  isObsidian
                    ? 'border-white/12 bg-[#0D1426]/80 text-white backdrop-blur-md hover:border-indigo-400/50'
                    : 'border-slate-200 bg-white text-slate-900 shadow-2xs hover:border-indigo-300'
                }`}
              >
                <div className="p-4 pl-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    {exam.access === 'free' ? (
                      <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-300 ring-1 ring-emerald-400/35">
                        MIỄN PHÍ
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[10px] font-extrabold text-amber-300 ring-1 ring-amber-400/35">
                        <Crown className="h-2.5 w-2.5" />
                        VIP
                      </span>
                    )}
                    <div className="flex items-center gap-1" title={`Độ khó ${meta.difficultyDots}/5`}>
                      {[1, 2, 3, 4, 5].map((dot) => (
                        <span
                          key={dot}
                          className={`h-1.5 w-1.5 rounded-full ${
                            dot <= meta.difficultyDots
                              ? 'bg-amber-400'
                              : isObsidian
                              ? 'bg-white/15'
                              : 'bg-slate-200'
                          }`}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <span
                      className={`rounded-md px-2 py-0.5 font-mono text-xs font-extrabold ${
                        isObsidian
                          ? 'bg-white/10 text-indigo-200'
                          : 'bg-indigo-50 text-indigo-700'
                      }`}
                    >
                      {meta.code}
                    </span>
                    <button
                      type="button"
                      onClick={() => setPreviewExam(exam)}
                      className={`inline-flex items-center gap-1 text-[10px] font-bold transition ${
                        isObsidian ? 'text-slate-400 hover:text-white' : 'text-slate-500 hover:text-indigo-700'
                      }`}
                    >
                      <Eye className="h-3 w-3" />
                      Xem nhanh
                    </button>
                  </div>

                  <h3 className="text-sm font-extrabold leading-snug line-clamp-2 group-hover:text-indigo-400">
                    {exam.title}
                  </h3>

                  <ul className={`space-y-1 text-[11px] ${isObsidian ? 'text-slate-300' : 'text-slate-600'}`}>
                    {meta.bullets.slice(0, 2).map((b, bIdx) => (
                      <li key={bIdx} className="flex items-start gap-1.5">
                        <Check className="mt-0.5 h-3 w-3 shrink-0 text-emerald-400" />
                        <span className="line-clamp-1">{b}</span>
                      </li>
                    ))}
                  </ul>

                  <div className={`flex items-center justify-between text-[11px] font-semibold ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {exam.durationMin}p · {exam.questionCount} câu
                    </span>
                    <span className="text-[10px]">{meta.practiceCount}</span>
                  </div>
                </div>

                <div
                  className={`flex items-center justify-between gap-2 border-t px-4 pl-5 py-3 ${
                    isObsidian ? 'border-white/10 bg-white/[0.02]' : 'border-slate-100 bg-slate-50/70'
                  }`}
                >
                  {completed ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Đã làm
                    </span>
                  ) : (
                    <span className="text-[11px] font-semibold text-slate-400">
                      {exam.level}
                    </span>
                  )}

                  <button
                    type="button"
                    id={`exam-card-cta-${exam.slug}`}
                    onClick={() => setSelectedExamForModal(exam)}
                    className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[11px] font-extrabold transition ${
                      locked
                        ? 'bg-amber-400/20 text-amber-300 ring-1 ring-amber-400/40 hover:bg-amber-400 hover:text-slate-950'
                        : completed
                        ? 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40 hover:bg-emerald-500 hover:text-slate-950'
                        : 'bg-indigo-600 text-white hover:bg-indigo-500'
                    }`}
                  >
                    {locked ? (
                      <>
                        <Lock className="h-3 w-3" />
                        Mở VIP
                      </>
                    ) : completed ? (
                      <>
                        Thử lại
                        <RotateCcw className="h-3 w-3" />
                      </>
                    ) : (
                      <>
                        Kiểm tra
                        <ArrowRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" />
                      </>
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>

        {filteredExams.length === 0 && (
          <div
            className={`rounded-2xl border p-10 text-center ${
              isObsidian ? 'obsidian-glass text-slate-300' : 'border-slate-200 bg-white text-slate-700'
            }`}
          >
            <p className="text-sm font-bold">Không tìm thấy đề thi nào khớp bộ lọc hiện tại.</p>
          </div>
        )}
      </section>

      {/* Exam Blueprint Quick-Preview Modal */}
      {previewExam && (
        <div
          id="exam-blueprint-preview-modal"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
          onClick={() => setPreviewExam(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 shadow-2xl space-y-4"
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

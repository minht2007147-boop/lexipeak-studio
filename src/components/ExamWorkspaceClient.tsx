'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Clock,
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Crown,
  Lock,
  LogIn,
  Flag,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Sparkles,
  Grid,
  Lightbulb,
  GripVertical,
  Headphones,
  ExternalLink,
  Highlighter,
  Send,
  ShieldCheck,
  Columns2,
  FileText,
} from 'lucide-react';
import { auth } from '@/lib/firebase-client';
import { useAuth } from '@/context/AuthContext';
import { countWords } from '@/lib/grading';
import {
  BilingualScriptBlock,
  ExamContent,
  ExamPart,
  ExamQuestion,
  ExamSection,
  ExamSessionMode,
  ExamSubmission,
  ExamSummary,
  GradedQuestionResult,
  WritingEvaluation,
} from '@/types/exam';

function formatHhMmSs(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function formatAudioTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

interface PaletteSlot {
  label: string;
  questionId: string;
  sectionIdx: number;
  partIdx: number;
  slotIndex?: number; // for multi-select (0, 1, 2)
}

export function ExamWorkspaceClient({ slug }: { slug: string }) {
  const { user, isVip, signInWithGoogle, openAuthModal, openVipModal, getIdToken } = useAuth();

  // Loading & VIP Lock state
  const [loadingExam, setLoadingExam] = useState(true);
  const [lockedState, setLockedState] = useState<{
    locked: boolean;
    reason?: string;
    summary?: ExamSummary;
    examHeader?: ExamContent['examHeader'];
    sectionOutline?: { id: string; code: string; title: string; pointsLabel: string; partCount: number }[];
  } | null>(null);
  const [exam, setExam] = useState<ExamContent | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);

  // Pre-exam Mode Selector & Session state
  const [sessionStarted, setSessionStarted] = useState(false);
  const [examMode, setExamMode] = useState<ExamSessionMode>('real');
  const [remainingSec, setRemainingSec] = useState(3600);
  const [timerPaused, setTimerPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Active Section & Part
  const [activeSecIdx, setActiveSecIdx] = useState(0);
  const [activePartIdx, setActivePartIdx] = useState(0);

  // Split-screen draggable ratio (28% .. 72%)
  const [leftRatio, setLeftRatio] = useState<number>(50);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  // CBT UI toggles
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [showHints, setShowHints] = useState(false);
  const [highlightedKeys, setHighlightedKeys] = useState<Record<string, boolean>>({});
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({});

  // Answers & Submission results
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<ExamSubmission | null>(null);
  const [gradedResults, setGradedResults] = useState<Record<string, GradedQuestionResult> | null>(
    null
  );
  const [postSubmitScripts, setPostSubmitScripts] = useState<
    Record<string, BilingualScriptBlock[] | undefined>
  >({});
  const [modelAnswers, setModelAnswers] = useState<Record<string, string | undefined>>({});

  // Audio player state
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [audioPlaying, setAudioPlaying] = useState(false);
  const [audioCurrent, setAudioCurrent] = useState(0);
  const [audioDuration, setAudioDuration] = useState(0);
  const [audioRate, setAudioRate] = useState(1.0);
  const [audioEndedCount, setAudioEndedCount] = useState(0);
  const [useDriveEmbed, setUseDriveEmbed] = useState(false);

  // Load saved split ratio from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const saved = Number(window.localStorage.getItem('lexipeak_split_ratio'));
    if (Number.isFinite(saved) && saved >= 28 && saved <= 72) {
      setLeftRatio(saved);
    }
  }, []);

  const updateSplitRatio = useCallback((next: number) => {
    const clamped = Math.min(72, Math.max(28, Math.round(next * 10) / 10));
    setLeftRatio(clamped);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('lexipeak_split_ratio', String(clamped));
    }
  }, []);

  // Fetch exam content from protected server API
  const loadExam = useCallback(async () => {
    setLoadingExam(true);
    setFetchError(null);
    try {
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : await getIdToken();
      const res = await fetch(`/api/exams/${slug}`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      const data = await res.json();

      if (res.status === 403 && data.locked) {
        setLockedState(data);
        setExam(null);
      } else if (!res.ok) {
        setFetchError(data.error || 'Không thể tải dữ liệu đề thi.');
      } else {
        setLockedState(null);
        setExam(data.exam as ExamContent);
        setRemainingSec((data.exam as ExamContent).summary.durationMin * 60);
      }
    } catch (err) {
      setFetchError((err as Error)?.message || 'Lỗi kết nối máy chủ.');
    } finally {
      setLoadingExam(false);
    }
  }, [slug, getIdToken]);

  useEffect(() => {
    loadExam();
  }, [loadExam, user, isVip]);

  // Drag handle mouse & touch listeners
  useEffect(() => {
    const handleMove = (clientX: number) => {
      if (!isDraggingRef.current || !splitContainerRef.current) return;
      const rect = splitContainerRef.current.getBoundingClientRect();
      if (rect.width <= 0) return;
      const pct = ((clientX - rect.left) / rect.width) * 100;
      updateSplitRatio(pct);
    };

    const onMouseMove = (e: MouseEvent) => handleMove(e.clientX);
    const onTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) handleMove(e.touches[0].clientX);
    };
    const stopDrag = () => {
      isDraggingRef.current = false;
      document.body.style.cursor = '';
      document.body.style.userSelect = '';
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', stopDrag);
    window.addEventListener('touchmove', onTouchMove, { passive: true });
    window.addEventListener('touchend', stopDrag);
    return () => {
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', stopDrag);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', stopDrag);
    };
  }, [updateSplitRatio]);

  // Leave-page confirmation during active Real Exam Mode
  useEffect(() => {
    if (!sessionStarted || submission || examMode !== 'real') return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [sessionStarted, submission, examMode]);

  // Submit handler
  const handleSubmitExam = useCallback(
    async (isAutoSubmit = false) => {
      if (!exam || submitting || submission) return;
      setSubmitError(null);
      setSubmitting(true);

      try {
        let currentUser = auth.currentUser;
        if (!currentUser) {
          currentUser = await signInWithGoogle();
          if (!currentUser) {
            setSubmitError(
              'Vui lòng đăng nhập Google để hệ thống chấm bài tự động và mở khóa Đáp án & Script song ngữ.'
            );
            setSubmitting(false);
            return;
          }
        }

        const token = await currentUser.getIdToken();
        const res = await fetch('/api/submissions', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            examSlug: exam.slug,
            examMode,
            timeSpentSec: elapsedSec,
            answers,
            autoSubmitted: isAutoSubmit,
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          setSubmitError(data.error || 'Chấm bài thất bại. Vui lòng thử lại.');
        } else {
          setSubmission(data.submission as ExamSubmission);
          setGradedResults(data.results as Record<string, GradedQuestionResult>);
          setPostSubmitScripts(data.postSubmitScripts || {});
          setModelAnswers(data.modelAnswers || {});
          if (audioRef.current) {
            audioRef.current.pause();
            setAudioPlaying(false);
          }
        }
      } catch (err) {
        setSubmitError((err as Error)?.message || 'Lỗi kết nối khi nộp bài.');
      } finally {
        setSubmitting(false);
      }
    },
    [exam, submitting, submission, signInWithGoogle, examMode, elapsedSec, answers]
  );

  // Countdown timer tick + auto-submit at 00:00:00 in Real Exam Mode
  useEffect(() => {
    if (!sessionStarted || submission || timerPaused) return;
    const interval = setInterval(() => {
      setElapsedSec((prev) => prev + 1);
      setRemainingSec((prev) => {
        if (prev <= 1) {
          if (examMode === 'real') {
            handleSubmitExam(true);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [sessionStarted, submission, timerPaused, examMode, handleSubmitExam]);

  // Build full Question Palette slots (1..105 + W1, W2)
  const paletteSlots: PaletteSlot[] = useMemo(() => {
    if (!exam) return [];
    const slots: PaletteSlot[] = [];
    let writingIdx = 1;
    exam.sections.forEach((sec, sIdx) => {
      sec.parts.forEach((part, pIdx) => {
        part.questions.forEach((q) => {
          if (q.type === 'multi-select' && q.endNumber && q.endNumber >= q.number) {
            for (let n = q.number; n <= q.endNumber; n++) {
              slots.push({
                label: String(n),
                questionId: q.id,
                sectionIdx: sIdx,
                partIdx: pIdx,
                slotIndex: n - q.number,
              });
            }
          } else if (q.type === 'writing') {
            slots.push({
              label: `W${writingIdx++}`,
              questionId: q.id,
              sectionIdx: sIdx,
              partIdx: pIdx,
            });
          } else {
            slots.push({
              label: String(q.number),
              questionId: q.id,
              sectionIdx: sIdx,
              partIdx: pIdx,
            });
          }
        });
      });
    });
    return slots;
  }, [exam]);

  const isSlotAnswered = useCallback(
    (slot: PaletteSlot): boolean => {
      const val = answers[slot.questionId];
      if (val === undefined || val === null) return false;
      if (Array.isArray(val)) {
        return slot.slotIndex !== undefined ? val.length > slot.slotIndex : val.length > 0;
      }
      if (typeof val === 'object') {
        const obj = val as { mistake?: string; correction?: string };
        return Boolean((obj.mistake && obj.mistake.trim()) || (obj.correction && obj.correction.trim()));
      }
      return String(val).trim().length > 0;
    },
    [answers]
  );

  const answeredSlotCount = useMemo(
    () => paletteSlots.filter((s) => isSlotAnswered(s)).length,
    [paletteSlots, isSlotAnswered]
  );

  const jumpToQuestion = (slot: PaletteSlot) => {
    setActiveSecIdx(slot.sectionIdx);
    setActivePartIdx(slot.partIdx);
    setPaletteOpen(false);
    setTimeout(() => {
      const el = document.getElementById(`question-card-${slot.questionId}`);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 60);
  };

  if (loadingExam) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <div className="inline-block h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
        <p className="mt-3 text-sm font-semibold text-slate-600">
          Đang khởi tạo phòng thi CBT LexiPeak...
        </p>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="mx-auto max-w-xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-rose-200 bg-white p-6">
          <p className="text-sm font-bold text-rose-700">{fetchError}</p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
          >
            Quay về Kho đề thi
          </Link>
        </div>
      </div>
    );
  }

  // Server-enforced VIP Gate Screen
  if (lockedState?.locked && lockedState.summary) {
    const s = lockedState.summary;
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <div className="overflow-hidden rounded-2xl border-2 border-amber-300 bg-white shadow-md">
          <div className="bg-amber-50 px-6 py-4 border-b border-amber-200 flex items-center justify-between">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-3 py-1 text-xs font-extrabold text-white">
              <Crown className="h-3.5 w-3.5" />
              ĐỀ THI ĐẶC QUYỀN VIP
            </span>
            <span className="text-xs font-bold text-amber-900">
              {s.durationMin} phút · {s.questionCount} câu hỏi
            </span>
          </div>

          <div className="p-6 sm:p-8 space-y-5">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                {s.provinceOrSource} · {s.category}
              </div>
              <h1 className="mt-1 text-2xl font-extrabold text-slate-900">{s.title}</h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.subtitle}</p>
            </div>

            {lockedState.sectionOutline && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2">
                <div className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Cấu trúc bài thi được bảo vệ trên máy chủ
                </div>
                {lockedState.sectionOutline.map((sec) => (
                  <div
                    key={sec.id}
                    className="flex items-center justify-between rounded-lg bg-white px-3.5 py-2 text-xs ring-1 ring-slate-200/70"
                  >
                    <span className="font-bold text-slate-800">{sec.title}</span>
                    <span className="font-mono font-semibold text-indigo-700">
                      {sec.pointsLabel} ({sec.partCount} parts)
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-900 flex items-start gap-2.5">
              <Lock className="h-4 w-4 shrink-0 text-amber-600 mt-0.5" />
              <div>
                {lockedState.reason === 'AUTH_REQUIRED'
                  ? 'Vui lòng đăng nhập tài khoản học viên và kích hoạt gói VIP để tải đề thi, Audio gốc 29:33, Full Script song ngữ và chấm điểm AI Examiner.'
                  : 'Tài khoản hiện tại của bạn đang ở gói Starter Free. Hãy nâng cấp VIP Sprint (59.000đ), VIP Pro (149.000đ) hoặc VIP Elite HSGQG (399.000đ) qua Vietcombank VietQR hoặc nhập mã PIN VIP.'}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              {!user ? (
                <button
                  type="button"
                  id="locked-exam-signin-btn"
                  onClick={openAuthModal}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-indigo-700"
                >
                  <LogIn className="h-4 w-4" />
                  Đăng nhập tài khoản
                </button>
              ) : null}
              <button
                type="button"
                id="locked-exam-upgrade-btn"
                onClick={() => openVipModal('elite', 'vietqr')}
                className="inline-flex items-center gap-2 rounded-xl bg-amber-500 px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-amber-600"
              >
                <Crown className="h-4 w-4" />
                Mở khóa bằng VietQR / Mã PIN
              </button>
              <Link
                href="/pricing"
                className="rounded-xl border border-slate-200 px-4 py-3 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                So sánh 4 gói VIP
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!exam) return null;

  // Pre-Exam Mode Selector Screen
  if (!sessionStarted) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
          {exam.examHeader ? (
            <div className="rounded-xl border border-slate-200 bg-[#F8FAFC] p-4 text-center space-y-1">
              <div className="text-xs font-bold tracking-wider text-slate-500">
                {exam.examHeader.authority}
              </div>
              <h1 className="text-lg sm:text-xl font-extrabold text-slate-900">
                {exam.examHeader.examName} · {exam.examHeader.schoolYear}
              </h1>
              <div className="text-xs font-semibold text-indigo-700">
                {exam.examHeader.subject} — {exam.examHeader.examDate}
              </div>
            </div>
          ) : (
            <div>
              <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
                {exam.summary.category} · {exam.summary.level}
              </span>
              <h1 className="mt-2 text-2xl font-extrabold text-slate-900">{exam.summary.title}</h1>
              <p className="mt-1 text-sm text-slate-600">{exam.summary.subtitle}</p>
            </div>
          )}

          <div>
            <h2 className="text-sm font-bold uppercase tracking-wider text-slate-500">
              Chọn chế độ vào phòng thi CBT (Màn hình kéo dãn 2 bên)
            </h2>
            <div className="mt-3 grid grid-cols-1 gap-4 md:grid-cols-2">
              <button
                type="button"
                id="select-mode-real"
                onClick={() => setExamMode('real')}
                className={`rounded-2xl border-2 p-5 text-left transition ${
                  examMode === 'real'
                    ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-[11px] font-extrabold text-rose-800">
                    CHUẨN PHÒNG THI QUỐC GIA
                  </span>
                  <Clock className="h-5 w-5 text-indigo-600" />
                </div>
                <div className="mt-3 text-base font-extrabold text-slate-900">
                  Chế độ Thi Thật (Real Exam)
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                  <li>
                    • Đếm ngược nghiêm ngặt{' '}
                    <strong className="font-mono text-slate-900">
                      {formatHhMmSs(exam.summary.durationMin * 60)}
                    </strong>{' '}
                    (cảnh báo vàng &lt; 15:00, đỏ &lt; 05:00, tự động nộp khi hết giờ).
                  </li>
                  <li>• Ẩn toàn bộ gợi ý, đáp án và Script song ngữ cho tới khi nộp bài.</li>
                  <li>• Áp dụng quy tắc nghe thực chiến (Part 1–2: 1 lần · Part 3–4: 2 lần).</li>
                </ul>
              </button>

              <button
                type="button"
                id="select-mode-practice"
                onClick={() => setExamMode('practice')}
                className={`rounded-2xl border-2 p-5 text-left transition ${
                  examMode === 'practice'
                    ? 'border-indigo-600 bg-indigo-50/50 ring-2 ring-indigo-600/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-800">
                    PHÂN TÍCH CHUYÊN SÂU
                  </span>
                  <Sparkles className="h-5 w-5 text-emerald-600" />
                </div>
                <div className="mt-3 text-base font-extrabold text-slate-900">
                  Chế độ Luyện Tập (Practice)
                </div>
                <ul className="mt-2 space-y-1.5 text-xs text-slate-600">
                  <li>• Cho phép Tạm dừng / Tiếp tục đồng hồ bất cứ lúc nào.</li>
                  <li>• Tua tự do Audio (-10s / +10s) và chỉnh tốc độ nghe (0.85x · 1.0x · 1.15x).</li>
                  <li>• Bật/tắt Gợi ý tư duy (Hints) & Dàn ý bài viết ngay trong lúc làm bài.</li>
                </ul>
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-5">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <Columns2 className="h-4 w-4 text-indigo-600" />
              <span>
                Hỗ trợ thanh kéo dãn 2 bên mượt mà (28%–72%) & tổ hợp tỷ lệ nhanh 40/60 · 50/50 · 60/40.
              </span>
            </div>
            <button
              type="button"
              id="start-exam-session-btn"
              onClick={() => {
                setRemainingSec(exam.summary.durationMin * 60);
                setTimerPaused(false);
                setShowHints(examMode === 'practice');
                setSessionStarted(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-extrabold text-white shadow-sm transition hover:bg-indigo-700"
            >
              Bắt đầu làm bài ({examMode === 'real' ? 'Thi Thật' : 'Luyện Tập'})
            </button>
          </div>
        </div>
      </div>
    );
  }

  const activeSection: ExamSection = exam.sections[activeSecIdx] || exam.sections[0];
  const activePart: ExamPart = activeSection.parts[activePartIdx] || activeSection.parts[0];

  const timerColorClass =
    remainingSec < 300
      ? 'bg-rose-600 text-white animate-pulse'
      : remainingSec < 900
      ? 'bg-amber-500 text-white'
      : 'bg-slate-900 text-white';

  const maxPlaysForPart =
    examMode === 'real' && !submission
      ? activePart.listenRule === 'once'
        ? 1
        : 2
      : 99;

  const toggleAudioPlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      if (examMode === 'real' && !submission && audioEndedCount >= maxPlaysForPart) {
        return;
      }
      el.play().catch(() => {});
      setAudioPlaying(true);
    } else {
      el.pause();
      setAudioPlaying(false);
    }
  };

  const seekAudioBy = (delta: number) => {
    const el = audioRef.current;
    if (!el) return;
    if (examMode === 'real' && !submission) return;
    el.currentTime = Math.max(0, Math.min(el.duration || 0, el.currentTime + delta));
  };

  const changeAudioRate = (rate: number) => {
    if (examMode === 'real' && !submission) return;
    setAudioRate(rate);
    if (audioRef.current) {
      audioRef.current.playbackRate = rate;
    }
  };

  return (
    <div className="flex flex-col bg-[#F5F7FB]">
      {/* CBT Top Sticky Action Bar */}
      <div className="sticky top-16 z-30 border-b border-slate-200 bg-white px-3 py-2 sm:px-5 shadow-2xs">
        <div className="mx-auto flex max-w-[1600px] flex-wrap items-center justify-between gap-2">
          {/* Section Tabs */}
          <div className="flex flex-wrap items-center gap-1.5">
            {exam.sections.map((sec, idx) => {
              const active = idx === activeSecIdx;
              return (
                <button
                  key={sec.id}
                  type="button"
                  id={`exam-section-tab-${sec.code}`}
                  onClick={() => {
                    setActiveSecIdx(idx);
                    setActivePartIdx(0);
                  }}
                  className={`rounded-lg px-3 py-1.5 text-xs font-bold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {sec.title}
                </button>
              );
            })}
          </div>

          {/* Right Controls: Quick Split Ratios, Hints, Palette, Timer, Submit */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Quick Split Ratio Buttons on Desktop */}
            <div className="hidden lg:flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-[11px] font-bold">
              {[
                { label: '40/60', val: 40 },
                { label: '50/50', val: 50 },
                { label: '60/40', val: 60 },
              ].map((preset) => (
                <button
                  key={preset.label}
                  type="button"
                  id={`split-preset-${preset.val}`}
                  onClick={() => updateSplitRatio(preset.val)}
                  className={`rounded-md px-2 py-1 transition ${
                    Math.round(leftRatio) === preset.val
                      ? 'bg-indigo-600 text-white'
                      : 'text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {preset.label}
                </button>
              ))}
            </div>

            {examMode === 'practice' && !submission && (
              <button
                type="button"
                id="toggle-practice-hints-btn"
                onClick={() => setShowHints((v) => !v)}
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-bold transition ${
                  showHints
                    ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" />
                Gợi ý
              </button>
            )}

            <button
              type="button"
              id="toggle-cbt-palette-btn"
              onClick={() => setPaletteOpen((v) => !v)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              <Grid className="h-3.5 w-3.5 text-indigo-600" />
              <span>
                {answeredSlotCount}/{paletteSlots.length}
              </span>
            </button>

            {/* Countdown Timer */}
            <div className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-mono text-xs font-extrabold ${timerColorClass}`}>
              <Clock className="h-3.5 w-3.5" />
              <span id="cbt-countdown-display">{formatHhMmSs(remainingSec)}</span>
              {examMode === 'practice' && !submission && (
                <button
                  type="button"
                  id="practice-pause-timer-btn"
                  onClick={() => setTimerPaused((p) => !p)}
                  className="ml-1 rounded bg-white/20 px-1.5 py-0.5 text-[10px] hover:bg-white/30"
                >
                  {timerPaused ? 'Tiếp' : 'Dừng'}
                </button>
              )}
            </div>

            {!submission ? (
              <button
                type="button"
                id="submit-exam-btn"
                disabled={submitting}
                onClick={() => handleSubmitExam(false)}
                className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-60"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Đang chấm...' : 'Nộp bài'}
              </button>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-100 px-3 py-1.5 text-xs font-extrabold text-emerald-800">
                <ShieldCheck className="h-4 w-4" />
                Đã chấm: {submission.score.toFixed(2)}/{submission.maxScore.toFixed(2)}
              </span>
            )}
          </div>
        </div>

        {/* Part Sub-navigation Bar */}
        {activeSection.parts.length > 1 && (
          <div className="mx-auto mt-2 flex max-w-[1600px] flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2">
            {activeSection.parts.map((part, pIdx) => (
              <button
                key={part.id}
                type="button"
                id={`exam-part-tab-${part.id}`}
                onClick={() => setActivePartIdx(pIdx)}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  pIdx === activePartIdx
                    ? 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-300'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {part.title}
              </button>
            ))}
          </div>
        )}

        {/* Collapsible CBT Question Palette Drawer */}
        {paletteOpen && (
          <div className="mx-auto mt-2 max-w-[1600px] rounded-xl border border-slate-200 bg-slate-50 p-3.5 shadow-inner">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-slate-800">
                Bảng điều hướng câu hỏi CBT ({answeredSlotCount}/{paletteSlots.length} đã điền)
              </span>
              <div className="flex items-center gap-3 text-[11px] text-slate-600">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-indigo-600" /> Đã trả lời
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs bg-amber-400" /> Đánh dấu xem lại
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2.5 w-2.5 rounded-xs border border-slate-300 bg-white" /> Chưa làm
                </span>
              </div>
            </div>
            <div className="grid grid-cols-10 gap-1.5 sm:grid-cols-15 md:grid-cols-20 lg:grid-cols-25">
              {paletteSlots.map((slot) => {
                const answered = isSlotAnswered(slot);
                const flagged = flaggedQuestions[slot.questionId];
                const res = gradedResults?.[slot.questionId];
                let colorCls = 'border-slate-300 bg-white text-slate-700 hover:border-indigo-400';

                if (res) {
                  colorCls = res.isCorrect
                    ? 'border-emerald-600 bg-emerald-600 text-white'
                    : res.isPartial
                    ? 'border-amber-500 bg-amber-500 text-white'
                    : 'border-rose-500 bg-rose-500 text-white';
                } else if (flagged) {
                  colorCls = 'border-amber-500 bg-amber-400 text-slate-950';
                } else if (answered) {
                  colorCls = 'border-indigo-600 bg-indigo-600 text-white';
                }

                return (
                  <button
                    key={`${slot.questionId}-${slot.label}`}
                    type="button"
                    onClick={() => jumpToQuestion(slot)}
                    className={`flex h-7 items-center justify-center rounded-md border font-mono text-[11px] font-bold transition ${colorCls}`}
                  >
                    {slot.label}
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {submitError && (
        <div
          role="alert"
          className="mx-auto mt-3 max-w-5xl rounded-xl bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700 ring-1 ring-rose-200"
        >
          {submitError}
        </div>
      )}

      {/* DRAGGABLE 2-SIDE RESIZABLE SPLIT-SCREEN WORKSPACE */}
      <div
        ref={splitContainerRef}
        className="mx-auto flex w-full max-w-[1600px] flex-col lg:flex-row px-3 py-3 sm:px-5 gap-3 lg:gap-0"
      >
        {/* LEFT PANE: Reading Passage / Numbered Lines / Word Box / Audio + Bilingual Script / Writing Data Table */}
        <div
          style={{ ['--left-pane-w' as string]: `${leftRatio}%` }}
          className="w-full lg:w-[calc(var(--left-pane-w)-6px)] lg:h-[calc(100vh-9.25rem)] lg:overflow-y-auto studio-scroll rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-5"
        >
          <div className="border-b border-slate-100 pb-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="rounded-md bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-indigo-700">
                {activeSection.title} · {activePart.pointsLabel}
              </span>
              {Object.values(highlightedKeys).some(Boolean) && (
                <button
                  type="button"
                  onClick={() => setHighlightedKeys({})}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 hover:underline"
                >
                  <Highlighter className="h-3.5 w-3.5" />
                  Xóa highlight
                </button>
              )}
            </div>
            <h2 className="mt-2 text-lg font-extrabold text-slate-900">{activePart.title}</h2>
            {activePart.subtitle && (
              <p className="text-xs font-semibold text-slate-500">{activePart.subtitle}</p>
            )}
            <p className="mt-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-700 ring-1 ring-slate-200/70">
              {activePart.instructions}
            </p>
          </div>

          {/* Listening Audio Studio Player */}
          {activeSection.audioUrl && (
            <div className="rounded-2xl border border-indigo-200 bg-indigo-50/50 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Headphones className="h-4 w-4 text-indigo-600" />
                  <span className="text-xs font-extrabold text-slate-900">
                    Audio Phòng Thi ({activeSection.audioDurationLabel || 'MP3'})
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  {activePart.listenRule && (
                    <span className="rounded-full bg-amber-100 px-2.5 py-0.5 text-[11px] font-bold text-amber-900">
                      Quy định Thi Thật:{' '}
                      {activePart.listenRule === 'once' ? 'Part 1–2 Nghe 1 lần' : 'Part 3–4 Nghe 2 lần'}
                    </span>
                  )}
                  {activeSection.fallbackDriveUrl && (
                    <button
                      type="button"
                      onClick={() => setUseDriveEmbed((v) => !v)}
                      className="text-[11px] font-bold text-indigo-600 hover:underline"
                    >
                      {useDriveEmbed ? 'Dùng trình phát gốc' : 'Nguồn dự phòng Drive'}
                    </button>
                  )}
                </div>
              </div>

              {!useDriveEmbed ? (
                <>
                  <audio
                    ref={audioRef}
                    src={activeSection.audioUrl}
                    preload="metadata"
                    onTimeUpdate={(e) => setAudioCurrent(e.currentTarget.currentTime)}
                    onLoadedMetadata={(e) => setAudioDuration(e.currentTarget.duration || 0)}
                    onEnded={() => {
                      setAudioPlaying(false);
                      setAudioEndedCount((c) => c + 1);
                    }}
                  />

                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      id="audio-play-pause-btn"
                      onClick={toggleAudioPlay}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white shadow-2xs hover:bg-indigo-700"
                    >
                      {audioPlaying ? (
                        <>
                          <Pause className="h-3.5 w-3.5" /> Tạm dừng
                        </>
                      ) : (
                        <>
                          <Play className="h-3.5 w-3.5" /> Phát Audio
                        </>
                      )}
                    </button>

                    {(examMode === 'practice' || Boolean(submission)) && (
                      <>
                        <button
                          type="button"
                          onClick={() => seekAudioBy(-10)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> -10s
                        </button>
                        <button
                          type="button"
                          onClick={() => seekAudioBy(10)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                        >
                          <RotateCw className="h-3.5 w-3.5" /> +10s
                        </button>

                        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5 text-[11px] font-bold">
                          {[0.85, 1.0, 1.15].map((r) => (
                            <button
                              key={r}
                              type="button"
                              onClick={() => changeAudioRate(r)}
                              className={`rounded px-2 py-1 ${
                                audioRate === r ? 'bg-indigo-600 text-white' : 'text-slate-600'
                              }`}
                            >
                              {r}x
                            </button>
                          ))}
                        </div>
                      </>
                    )}

                    <span className="ml-auto font-mono text-xs font-bold text-slate-700">
                      {formatAudioTime(audioCurrent)} /{' '}
                      {audioDuration > 0
                        ? formatAudioTime(audioDuration)
                        : activeSection.audioDurationLabel || '29:33'}
                    </span>
                  </div>

                  <input
                    type="range"
                    min={0}
                    max={audioDuration || 1773}
                    value={audioCurrent}
                    disabled={examMode === 'real' && !submission}
                    onChange={(e) => {
                      if (examMode === 'real' && !submission) return;
                      const nextTime = Number(e.target.value);
                      setAudioCurrent(nextTime);
                      if (audioRef.current) audioRef.current.currentTime = nextTime;
                    }}
                    className="h-1.5 w-full cursor-pointer accent-indigo-600 disabled:cursor-not-allowed"
                  />

                  {activePart.audioStartHint && (
                    <div className="text-[11px] font-medium text-slate-600">
                      Mốc thời gian gợi ý của phần này: <strong>{activePart.audioStartHint}</strong>
                    </div>
                  )}
                </>
              ) : (
                <div className="space-y-2">
                  <iframe
                    src="https://drive.google.com/file/d/1H9crY6kJ4sPbVpcKah6OM3kJvIky7-ZY/preview"
                    className="h-20 w-full rounded-xl border border-slate-200 bg-white"
                    allow="autoplay"
                    title="Google Drive Audio Fallback"
                  />
                  {activeSection.fallbackDriveUrl && (
                    <a
                      href={activeSection.fallbackDriveUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-700 hover:underline"
                    >
                      Mở trực tiếp file Audio trên Google Drive
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Word Box (e.g., Part 3 Word Formation Q46–50) */}
          {activePart.wordBox && (
            <div className="rounded-xl border-2 border-slate-800 bg-slate-50 p-4">
              <div className="mb-2 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                Word Box (Chọn từ gốc & chia đúng dạng từ — có 4 từ nhiễu)
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                {activePart.wordBox.map((w) => (
                  <div
                    key={w}
                    className="rounded-lg border border-slate-300 bg-white py-1.5 text-center font-mono text-xs font-extrabold text-slate-900 shadow-2xs"
                  >
                    {w}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Reading / Cloze Passage with Click-to-Highlight Sentences */}
          {activePart.passageParagraphs && activePart.passageParagraphs.length > 0 && (
            <div className="space-y-3.5">
              {activePart.passageTitle && (
                <div className="flex items-center justify-between">
                  <h3 className="text-base font-extrabold tracking-tight text-slate-900">
                    {activePart.passageTitle}
                  </h3>
                  <span className="text-[11px] text-slate-400">
                    Bấm vào câu bất kỳ để tô sáng (Highlight)
                  </span>
                </div>
              )}
              <div className="space-y-3.5 text-[14.5px] leading-7 text-slate-800">
                {activePart.passageParagraphs.map((para, pIdx) => {
                  const sentences = para.match(/[^.!?]+[.!?]+|\s*[^.!?]+$/g) || [para];
                  return (
                    <p key={pIdx} className="text-justify">
                      {sentences.map((sent, sIdx) => {
                        const key = `${activePart.id}-${pIdx}-${sIdx}`;
                        const activeHl = highlightedKeys[key];
                        return (
                          <span
                            key={key}
                            onClick={() =>
                              setHighlightedKeys((prev) => ({ ...prev, [key]: !prev[key] }))
                            }
                            className={`cursor-pointer rounded-xs transition ${
                              activeHl ? 'reading-highlight' : 'hover:bg-slate-100'
                            }`}
                          >
                            {sent}{' '}
                          </span>
                        );
                      })}
                    </p>
                  );
                })}
              </div>
              {activePart.passageSource && (
                <p className="text-right text-xs font-semibold italic text-slate-500">
                  ({activePart.passageSource})
                </p>
              )}
            </div>
          )}

          {/* Numbered Lines Box for Error Correction (Q51–55) */}
          {activePart.numberedLines && (
            <div className="space-y-3">
              <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
                <div className="divide-y divide-slate-100">
                  {activePart.numberedLines.map((ln) => (
                    <div key={ln.lineNumber} className="flex items-baseline gap-3 px-3.5 py-2 text-sm">
                      <span className="w-7 shrink-0 select-none text-right font-mono text-xs font-extrabold text-indigo-600">
                        {ln.lineNumber}
                      </span>
                      <span className="leading-relaxed text-slate-800">{ln.text}</span>
                    </div>
                  ))}
                </div>
              </div>

              {activePart.exampleRow && (
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-700">
                  <strong>Ví dụ mẫu (0):</strong> Line{' '}
                  <code className="font-mono font-bold">{activePart.exampleRow.line}</code> · Mistake:{' '}
                  <code className="font-mono font-bold text-rose-700">
                    {activePart.exampleRow.mistake}
                  </code>{' '}
                  → Correction:{' '}
                  <code className="font-mono font-bold text-emerald-700">
                    {activePart.exampleRow.correction}
                  </code>
                </div>
              )}
            </div>
          )}

          {/* Sentence Choices A–H (Tinbergen Q66–72) */}
          {activePart.sentenceChoices && (
            <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Các câu A–H cần sắp xếp
              </div>
              {activePart.sentenceChoices.map((item) => (
                <div
                  key={item.label}
                  className="flex items-start gap-2.5 rounded-lg bg-white p-3 text-xs leading-relaxed text-slate-800 ring-1 ring-slate-200/70"
                >
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-indigo-100 font-mono font-extrabold text-indigo-800">
                    {item.label}
                  </span>
                  <span>{item.text}</span>
                </div>
              ))}
            </div>
          )}

          {/* Missing Paragraphs A–G (Gapped Text Q101–105) */}
          {activePart.missingParagraphs && (
            <div className="space-y-2.5 rounded-xl border border-slate-200 bg-slate-50/70 p-4">
              <div className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Missing Paragraphs (A–G · có 2 đoạn nhiễu)
              </div>
              {activePart.missingParagraphs.map((mp) => (
                <div
                  key={mp.label}
                  className="rounded-xl bg-white p-3.5 text-xs leading-relaxed text-slate-800 ring-1 ring-slate-200/80"
                >
                  <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded bg-indigo-600 font-mono font-extrabold text-white">
                    {mp.label}
                  </span>
                  {mp.text}
                </div>
              ))}
            </div>
          )}

          {/* Summary Completion Text (Listening Part 4 Q26–35 & Reading Part 4 Q95–100) */}
          {activePart.summaryPassage && (
            <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-4 space-y-2">
              <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                Văn bản tóm tắt (Summary Completion)
              </div>
              {activePart.summaryPassage.split('\n\n').map((p, idx) => (
                <p key={idx} className="text-sm leading-7 text-slate-800">
                  {p}
                </p>
              ))}
            </div>
          )}

          {/* Writing Part 1 UN 2019–2100 Population Table */}
          {activePart.populationTable && (
            <div className="overflow-hidden rounded-xl border border-slate-300 bg-white">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-300 bg-slate-100 text-slate-800">
                  <tr>
                    <th className="px-3 py-2.5 font-extrabold">#</th>
                    <th className="px-3 py-2.5 font-extrabold">2019 Country</th>
                    <th className="px-3 py-2.5 font-extrabold text-right">
                      2019 Population (Millions)
                    </th>
                    <th className="px-3 py-2.5 font-extrabold border-l border-slate-200">
                      2100 Projection Country
                    </th>
                    <th className="px-3 py-2.5 font-extrabold text-right">
                      2100 Projection (Millions)
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {activePart.populationTable.map((row) => (
                    <tr key={row.rank} className="hover:bg-slate-50">
                      <td className="px-3 py-2 font-mono font-bold text-slate-400">{row.rank}</td>
                      <td className="px-3 py-2 font-semibold text-slate-900">{row.country2019}</td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-slate-800">
                        {row.pop2019}
                      </td>
                      <td className="px-3 py-2 border-l border-slate-200 font-semibold text-indigo-950">
                        {row.country2100}
                      </td>
                      <td className="px-3 py-2 text-right font-mono font-bold text-indigo-700">
                        {row.pop2100}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Post-Submit Unlocked Full Bilingual Listening Transcript */}
          {submission && postSubmitScripts[activePart.id] && (
            <div className="rounded-2xl border-2 border-emerald-200 bg-emerald-50/40 p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-emerald-800">
                <FileText className="h-4 w-4" />
                Full Script Song Ngữ Anh – Việt (Đã mở khóa sau khi nộp bài)
              </div>
              <div className="space-y-3">
                {postSubmitScripts[activePart.id]?.map((blk, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-emerald-200/70 bg-white p-3.5 space-y-1.5 text-xs leading-relaxed"
                  >
                    {blk.speaker && (
                      <div className="font-extrabold text-indigo-700">{blk.speaker}</div>
                    )}
                    <p className="font-medium text-slate-900">{blk.en}</p>
                    <p className="border-t border-slate-100 pt-1.5 text-slate-600">{blk.vi}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* TACTILE VERTICAL DRAG HANDLE (Desktop lg: and up) */}
        <div
          id="cbt-split-drag-handle"
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để thay đổi kích thước 2 bên màn hình (Nhấp đúp để về 50/50)"
          title="Kéo sang trái/phải (28%–72%) · Nhấp đúp để đặt lại 50/50"
          onDoubleClick={() => updateSplitRatio(50)}
          onMouseDown={() => {
            isDraggingRef.current = true;
            document.body.style.cursor = 'col-resize';
            document.body.style.userSelect = 'none';
          }}
          onTouchStart={() => {
            isDraggingRef.current = true;
          }}
          className="hidden lg:flex w-3 shrink-0 cursor-col-resize flex-col items-center justify-center group select-none"
        >
          <div className="flex h-16 w-2.5 items-center justify-center rounded-full border border-slate-300 bg-white text-slate-400 shadow-2xs transition group-hover:border-indigo-500 group-hover:bg-indigo-50 group-hover:text-indigo-600">
            <GripVertical className="h-4 w-4" />
          </div>
        </div>

        {/* RIGHT PANE: Questions, Inputs, Writing Editor & Post-Submit Grading Report */}
        <div
          style={{ ['--right-pane-w' as string]: `${100 - leftRatio}%` }}
          className="w-full lg:w-[calc(var(--right-pane-w)-6px)] lg:h-[calc(100vh-9.25rem)] lg:overflow-y-auto studio-scroll rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-2xs space-y-4"
        >
          {/* Post-Submit Overall Score Banner */}
          {submission && (
            <div className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                    Kết quả chấm điểm chính thức
                  </div>
                  <div className="mt-0.5 text-2xl font-extrabold text-slate-900">
                    {submission.score.toFixed(2)} / {submission.maxScore.toFixed(2)} điểm ({submission.percentage}%)
                  </div>
                </div>
                <div className="text-right text-xs text-slate-600">
                  <div>
                    Trắc nghiệm & Tự luận ngắn:{' '}
                    <strong className="text-slate-900">
                      {submission.correctCount}/{submission.totalGradable} ý đúng
                    </strong>
                  </div>
                  <div>
                    Điểm Viết AI Examiner:{' '}
                    <strong className="text-indigo-700">
                      {submission.writingScore.toFixed(2)}/{submission.writingMaxScore.toFixed(2)}
                    </strong>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {submission.sectionScores.map((sec) => (
                  <div
                    key={sec.sectionId}
                    className="rounded-xl bg-white p-2.5 text-xs ring-1 ring-indigo-200/70"
                  >
                    <div className="truncate font-semibold text-slate-600">{sec.title}</div>
                    <div className="mt-0.5 font-mono font-extrabold text-indigo-700">
                      {sec.earned.toFixed(2)} / {sec.max.toFixed(2)}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Questions List for Active Part */}
          {activePart.questions.map((q: ExamQuestion) => {
            const res = gradedResults?.[q.id];
            const flagged = flaggedQuestions[q.id];
            const writingEval: WritingEvaluation | undefined = submission?.writingEvaluations.find(
              (w) => w.questionId === q.id
            );
            const val = answers[q.id];

            const numberBadge =
              q.endNumber && q.endNumber > q.number
                ? `Câu ${q.number}–${q.endNumber}`
                : q.type === 'writing'
                ? 'Bài Viết'
                : `Câu ${q.number}`;

            return (
              <div
                key={q.id}
                id={`question-card-${q.id}`}
                className={`rounded-2xl border p-4 sm:p-5 transition ${
                  res
                    ? res.isCorrect
                      ? 'border-emerald-300 bg-emerald-50/30'
                      : res.isPartial
                      ? 'border-amber-300 bg-amber-50/30'
                      : 'border-rose-300 bg-rose-50/25'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2">
                    <span className="rounded-lg bg-indigo-600 px-2.5 py-1 font-mono text-xs font-extrabold text-white">
                      {numberBadge}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      ({q.points} điểm)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() =>
                      setFlaggedQuestions((prev) => ({ ...prev, [q.id]: !prev[q.id] }))
                    }
                    className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold transition ${
                      flagged
                        ? 'bg-amber-100 text-amber-800'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-slate-600'
                    }`}
                    title="Đánh dấu xem lại"
                  >
                    <Flag className="h-3.5 w-3.5" />
                  </button>
                </div>

                <p className="mt-2.5 text-sm font-semibold leading-relaxed text-slate-900">
                  {q.prompt}
                </p>

                {/* Practice Mode Hint / Outline */}
                {showHints && !submission && (q.hintVi || q.sampleOutlineVi) && (
                  <div className="mt-2.5 rounded-xl border border-amber-200 bg-amber-50/80 p-3 text-xs whitespace-pre-line text-amber-900">
                    <strong className="font-bold">Gợi ý tư duy: </strong>
                    {q.hintVi || q.sampleOutlineVi}
                  </div>
                )}

                {/* 1. MCQ */}
                {q.type === 'mcq' && q.options && (
                  <div className="mt-3 grid grid-cols-1 gap-2">
                    {q.options.map((opt) => {
                      const checked = val === opt.label;
                      return (
                        <label
                          key={opt.label}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition ${
                            checked
                              ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 ring-1 ring-indigo-600'
                              : 'border-slate-200 bg-slate-50/50 text-slate-800 hover:bg-slate-100/70'
                          }`}
                        >
                          <input
                            type="radio"
                            name={q.id}
                            disabled={Boolean(submission)}
                            checked={checked}
                            onChange={() =>
                              setAnswers((prev) => ({ ...prev, [q.id]: opt.label }))
                            }
                            className="mt-0.5 h-4 w-4 accent-indigo-600"
                          />
                          <span>
                            <strong className="mr-1.5 font-mono font-extrabold text-indigo-700">
                              {opt.label}.
                            </strong>
                            {opt.text}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* 2. MULTI-SELECT (Q11–12 choose 2, Q13–15 choose 3) */}
                {q.type === 'multi-select' && q.options && (
                  <div className="mt-3 space-y-2">
                    <div className="text-[11px] font-bold text-indigo-700">
                      Đã chọn {Array.isArray(val) ? val.length : 0} / {q.selectCount || 2} đáp án
                    </div>
                    {q.options.map((opt) => {
                      const arr = Array.isArray(val) ? (val as string[]) : [];
                      const checked = arr.includes(opt.label);
                      const maxReached = !checked && arr.length >= (q.selectCount || 2);

                      return (
                        <label
                          key={opt.label}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-xl border px-3.5 py-2.5 text-xs font-medium transition ${
                            checked
                              ? 'border-indigo-600 bg-indigo-50/80 text-indigo-950 ring-1 ring-indigo-600'
                              : maxReached
                              ? 'border-slate-200 bg-slate-50 text-slate-400 cursor-not-allowed'
                              : 'border-slate-200 bg-slate-50/50 text-slate-800 hover:bg-slate-100/70'
                          }`}
                        >
                          <input
                            type="checkbox"
                            disabled={Boolean(submission) || maxReached}
                            checked={checked}
                            onChange={() => {
                              const next = checked
                                ? arr.filter((x) => x !== opt.label)
                                : [...arr, opt.label];
                              setAnswers((prev) => ({ ...prev, [q.id]: next }));
                            }}
                            className="mt-0.5 h-4 w-4 accent-indigo-600"
                          />
                          <span>
                            <strong className="mr-1.5 font-mono font-extrabold text-indigo-700">
                              {opt.label}.
                            </strong>
                            {opt.text}
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}

                {/* 3. SHORT INPUT / CLOZE / WORD FORMATION */}
                {q.type === 'input' && (
                  <div className="mt-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        disabled={Boolean(submission)}
                        value={typeof val === 'string' ? val : ''}
                        onChange={(e) =>
                          setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                        }
                        placeholder={q.placeholder || 'Nhập đáp án...'}
                        className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-100"
                      />
                      {q.maxWords && (
                        <span
                          className={`shrink-0 rounded-lg px-2.5 py-1 font-mono text-[11px] font-bold ${
                            countWords(typeof val === 'string' ? val : '') > q.maxWords
                              ? 'bg-rose-100 text-rose-700'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {countWords(typeof val === 'string' ? val : '')}/{q.maxWords} từ
                        </span>
                      )}
                    </div>
                  </div>
                )}

                {/* 4. ERROR CORRECTION (Line / Mistake / Correction) */}
                {q.type === 'error-correction' && (
                  <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-12">
                    {(() => {
                      const obj =
                        val && typeof val === 'object'
                          ? (val as { line?: string; mistake?: string; correction?: string })
                          : {};
                      return (
                        <>
                          <div className="sm:col-span-3">
                            <label className="mb-1 block text-[11px] font-bold text-slate-500">
                              Dòng (Line)
                            </label>
                            <input
                              type="number"
                              min={1}
                              max={20}
                              disabled={Boolean(submission)}
                              value={obj.line || ''}
                              onChange={(e) =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: { ...obj, line: e.target.value },
                                }))
                              }
                              placeholder="VD: 3"
                              className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm font-bold text-slate-900 focus:border-indigo-600 focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-4">
                            <label className="mb-1 block text-[11px] font-bold text-rose-600">
                              Từ sai (Mistake · 0.1đ)
                            </label>
                            <input
                              type="text"
                              disabled={Boolean(submission)}
                              value={obj.mistake || ''}
                              onChange={(e) =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: { ...obj, mistake: e.target.value },
                                }))
                              }
                              placeholder="Từ sai..."
                              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-600 focus:outline-none"
                            />
                          </div>
                          <div className="sm:col-span-5">
                            <label className="mb-1 block text-[11px] font-bold text-emerald-700">
                              Sửa lại (Correction · +0.1đ)
                            </label>
                            <input
                              type="text"
                              disabled={Boolean(submission)}
                              value={obj.correction || ''}
                              onChange={(e) =>
                                setAnswers((prev) => ({
                                  ...prev,
                                  [q.id]: { ...obj, correction: e.target.value },
                                }))
                              }
                              placeholder="Từ đúng..."
                              className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-indigo-600 focus:outline-none"
                            />
                          </div>
                        </>
                      );
                    })()}
                  </div>
                )}

                {/* 5. WRITING EDITOR (Table Synthesis + Critical Essay) */}
                {q.type === 'writing' && (
                  <div className="mt-3 space-y-3">
                    {q.rubricCriteria && (
                      <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600 space-y-1">
                        <div className="font-bold text-slate-800">Tiêu chí Hướng dẫn chấm:</div>
                        {q.rubricCriteria.map((rc, i) => (
                          <div key={i}>• {rc}</div>
                        ))}
                      </div>
                    )}

                    <textarea
                      rows={q.writingType === 'essay' ? 14 : 9}
                      disabled={Boolean(submission)}
                      value={typeof val === 'string' ? val : ''}
                      onChange={(e) =>
                        setAnswers((prev) => ({ ...prev, [q.id]: e.target.value }))
                      }
                      placeholder={
                        q.writingType === 'table-report'
                          ? 'Write your 150–200 word academic report summarizing the key demographic trends and comparisons...'
                          : 'Write your essay of at least 300 words developing clear arguments and concrete examples...'
                      }
                      className="w-full rounded-xl border border-slate-300 bg-white p-4 text-sm leading-relaxed text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-50"
                    />

                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-500">
                        Yêu cầu: <strong>{q.targetWordsLabel || `${q.minWords || 150}+ words`}</strong>
                      </span>
                      <span
                        className={`rounded-full px-3 py-0.5 font-mono font-bold ${
                          countWords(typeof val === 'string' ? val : '') >= (q.minWords || 150)
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}
                      >
                        {countWords(typeof val === 'string' ? val : '')} words
                      </span>
                    </div>
                  </div>
                )}

                {/* POST-SUBMIT EXPLANATION & AI WRITING REPORT */}
                {res && (
                  <div className="mt-4 space-y-3 border-t border-slate-200/80 pt-3.5 text-xs">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 font-extrabold">
                        {res.isCorrect ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700">
                            <CheckCircle2 className="h-4 w-4" /> Chính xác (+{res.earnedPoints}đ)
                          </span>
                        ) : res.isPartial ? (
                          <span className="inline-flex items-center gap-1 text-amber-700">
                            <AlertTriangle className="h-4 w-4" /> Đúng một phần (+{res.earnedPoints}/
                            {res.maxPoints}đ)
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700">
                            <XCircle className="h-4 w-4" /> Chưa chính xác (0/{res.maxPoints}đ)
                          </span>
                        )}
                      </div>
                      <div className="rounded-lg bg-white px-2.5 py-1 font-mono font-bold text-indigo-800 ring-1 ring-slate-200">
                        Đáp án chuẩn: {res.correctDisplay}
                      </div>
                    </div>

                    {writingEval && writingEval.criteria.length > 0 && (
                      <div className="rounded-xl border border-indigo-200 bg-white p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="font-extrabold text-indigo-700">
                            Báo cáo chấm bài AI Examiner 4 Tiêu Chí
                          </span>
                          <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-800">
                            {writingEval.bandEquivalent}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {writingEval.criteria.map((c) => (
                            <div
                              key={c.criterion}
                              className="rounded-lg border border-slate-200 bg-slate-50/70 p-2.5"
                            >
                              <div className="flex items-center justify-between font-bold text-slate-900">
                                <span>{c.criterion}</span>
                                <span className="font-mono text-indigo-700">
                                  {c.score}/{c.maxScore}
                                </span>
                              </div>
                              <p className="mt-1 text-[11px] text-slate-600">{c.commentVi}</p>
                            </div>
                          ))}
                        </div>
                        {writingEval.improvementsVi.length > 0 && (
                          <div className="rounded-lg bg-amber-50 p-2.5 text-[11px] text-amber-900">
                            <strong>Khuyến nghị nâng band:</strong>{' '}
                            {writingEval.improvementsVi.join(' ')}
                          </div>
                        )}
                      </div>
                    )}

                    {res.explanationVi && (
                      <p className="leading-relaxed text-slate-700">
                        <strong className="text-slate-900">Giải thích chi tiết: </strong>
                        {res.explanationVi}
                      </p>
                    )}

                    {modelAnswers[q.id] && (
                      <details className="rounded-xl border border-emerald-200 bg-white p-3">
                        <summary className="cursor-pointer font-bold text-emerald-800">
                          Xem Bài mẫu học thuật chuẩn C2 / Band 8.5+
                        </summary>
                        <p className="mt-2 whitespace-pre-line leading-relaxed text-slate-800">
                          {modelAnswers[q.id]}
                        </p>
                      </details>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {/* Bottom Part Navigation Buttons */}
          <div className="flex items-center justify-between border-t border-slate-100 pt-4">
            <button
              type="button"
              disabled={activeSecIdx === 0 && activePartIdx === 0}
              onClick={() => {
                if (activePartIdx > 0) {
                  setActivePartIdx((p) => p - 1);
                } else if (activeSecIdx > 0) {
                  const prevSec = exam.sections[activeSecIdx - 1];
                  setActiveSecIdx((s) => s - 1);
                  setActivePartIdx(prevSec.parts.length - 1);
                }
              }}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 disabled:opacity-40"
            >
              ← Phần trước
            </button>

            <button
              type="button"
              disabled={
                activeSecIdx === exam.sections.length - 1 &&
                activePartIdx === activeSection.parts.length - 1
              }
              onClick={() => {
                if (activePartIdx < activeSection.parts.length - 1) {
                  setActivePartIdx((p) => p + 1);
                } else if (activeSecIdx < exam.sections.length - 1) {
                  setActiveSecIdx((s) => s + 1);
                  setActivePartIdx(0);
                }
              }}
              className="rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-40"
            >
              Phần tiếp theo →
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

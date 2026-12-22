'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowLeft,
  ArrowRight,
  Clock,
  Crown,
  Lock,
  LogIn,
  Sparkles,
  Lightbulb,
  MoveHorizontal,
  Highlighter,
  Send,
  FileText,
  Maximize2,
  Minimize2,
  Sun,
  BookOpen,
  BarChart3,
  Pause,
  Play,
  X,
  RotateCcw,
  Check,
  CheckCircle2,
  StickyNote,
  ChevronDown,
  ChevronUp,
  Volume2,
} from 'lucide-react';
import { auth } from '@/lib/firebase-client';
import { useAuth } from '@/context/AuthContext';
import { buildPartQuestionGroups } from '@/lib/question-groups';
import { clearExamDraft, loadExamDraft, saveExamDraft } from '@/lib/exam-draft';
import {
  AN_GIANG_AUDIO_CHAPTERS,
  buildScriptSegments,
  findSegmentForQuestion,
  ScriptSegment,
} from '@/lib/script-segments';
import {
  BilingualScriptBlock,
  ExamContent,
  ExamPart,
  ExamSection,
  ExamSessionMode,
  ExamSubmission,
  ExamSummary,
  GradedQuestionResult,
} from '@/types/exam';
import {
  HighlightProvider,
  HighlightablePane,
  HighlightableText,
  useHighlights,
} from './HighlightableText';
import { ListeningAudioBar, ListeningAudioBarHandle } from './ListeningAudioBar';
import { InteractiveListeningScript } from './InteractiveListeningScript';
import { CdIeltsQuestionGroups } from './CdIeltsQuestionGroups';
import { ExamResultDashboard } from './ExamResultDashboard';
import { FocusAmbienceControl } from './FocusAmbienceControl';
import { awardStudyPoints } from '@/lib/study-rewards';

function formatHhMmSs(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = s % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
}

function normalizePartPassage(part: ExamPart): { label?: string; text: string }[] {
  if (Array.isArray(part.passage) && part.passage.length > 0) {
    return part.passage
      .map((item) => {
        const text =
          typeof item.text === 'string' && item.text.trim()
            ? item.text.trim()
            : Array.isArray(item.sentences)
            ? item.sentences.join(' ').trim()
            : '';
        return { label: item.label, text };
      })
      .filter((item) => item.text.length > 0);
  }
  if (Array.isArray(part.passageParagraphs) && part.passageParagraphs.length > 0) {
    return part.passageParagraphs
      .map((p) => ({ text: p }))
      .filter((item) => item.text.trim().length > 0);
  }
  return [];
}

const WORD_BOX_STEM_MAP: Record<string, string[]> = {
  BEAR: ['bear', 'forbear', 'forebear', 'unbear'],
  BIOLOGY: ['biolog'],
  DISTANCE: ['distan'],
  PARTY: ['part', 'partisan'],
  CULTURE: ['cultur'],
  CIVIL: ['civil'],
  ELEPHANT: ['elephant'],
  LAY: ['lay', 'outlay', 'laid'],
  RUN: ['run', 'outrun', 'ran'],
  VOICE: ['voic', 'vocal'],
};

function isWordBoxRootUsed(
  rootWord: string,
  answers: Record<string, unknown>,
  part: ExamPart
): boolean {
  const upper = rootWord.trim().toUpperCase();
  const stems = WORD_BOX_STEM_MAP[upper] || [upper.toLowerCase().slice(0, Math.max(3, upper.length - 1))];
  for (const q of part.questions) {
    const raw = answers[q.id];
    if (typeof raw !== 'string') continue;
    const val = raw.trim().toLowerCase();
    if (!val || val.length < 3) continue;
    if (stems.some((st) => val.includes(st))) {
      return true;
    }
  }
  return false;
}

type FontScale = 'sm' | 'md' | 'lg';
type PaperTheme = 'light' | 'warm' | 'contrast';

interface BottomSlot {
  label: string;
  questionId: string;
  sectionIdx: number;
  partIdx: number;
  slotIndex?: number;
}

function ClearHighlightsButton() {
  const { highlights, clearAllHighlights } = useHighlights();
  if (highlights.length === 0) return null;
  return (
    <button
      type="button"
      onClick={clearAllHighlights}
      title="Xóa toàn bộ highlight & ghi chú trong đề này"
      className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 hover:bg-amber-100"
    >
      <Highlighter className="h-3 w-3" />
      <span>{highlights.length} · Xóa</span>
    </button>
  );
}

function ExamStudioInner({ slug }: { slug: string }) {
  const searchParams = useSearchParams();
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
  const [examMode, setExamMode] = useState<ExamSessionMode>(() =>
    searchParams?.get('mode') === 'practice' ? 'practice' : 'real'
  );
  const [remainingSec, setRemainingSec] = useState(3600);
  const [timerPaused, setTimerPaused] = useState(false);
  const [elapsedSec, setElapsedSec] = useState(0);

  // Active Section / Part / Focus / Mobile Pane
  const [activeSecIdx, setActiveSecIdx] = useState(0);
  const [activePartIdx, setActivePartIdx] = useState(0);
  const [focusedQuestionId, setFocusedQuestionId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'left' | 'right'>('left');

  // Split-screen draggable ratio (22% .. 78%)
  const [leftRatio, setLeftRatio] = useState<number>(50);
  const [isDragging, setIsDragging] = useState(false);
  const splitContainerRef = useRef<HTMLDivElement | null>(null);
  const isDraggingRef = useRef(false);

  // Studio display preferences (font scale, paper theme, passage serif/sans, fullscreen)
  const [fontScale, setFontScale] = useState<FontScale>('md');
  const [paperTheme, setPaperTheme] = useState<PaperTheme>('light');
  const [passageFont, setPassageFont] = useState<'serif' | 'sans'>('serif');
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Wave 2B: Sound check, interactive audio sync, segment loop, passage pulse
  const [soundChecking, setSoundChecking] = useState(false);
  const audioBarRef = useRef<ListeningAudioBarHandle | null>(null);
  const [currentAudioSec, setCurrentAudioSec] = useState(0);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [loopSegmentId, setLoopSegmentId] = useState<string | null>(null);
  const [pulsedPassageId, setPulsedPassageId] = useState<string | null>(null);

  const playWebAudioSoundCheck = useCallback(() => {
    if (typeof window === 'undefined') return;
    setSoundChecking(true);
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const now = ctx.currentTime;
      const freqs = [523.25, 659.25, 783.99, 1046.5]; // C5 - E5 - G5 - C6 harmonic chime
      freqs.forEach((f, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(f, now + idx * 0.14);
        gain.gain.setValueAtTime(0.001, now + idx * 0.14);
        gain.gain.exponentialRampToValueAtTime(0.14, now + idx * 0.14 + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.14 + 0.55);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.14);
        osc.stop(now + idx * 0.14 + 0.6);
      });
      setTimeout(() => {
        ctx.close().catch(() => {});
        setSoundChecking(false);
      }, 1350);
    } catch {
      setTimeout(() => setSoundChecking(false), 1000);
    }
  }, []);

  // CBT toggles
  const [showHints, setShowHints] = useState(false);
  const [flaggedQuestions, setFlaggedQuestions] = useState<Record<string, boolean>>({});
  const [retryOnlyIds, setRetryOnlyIds] = useState<Set<string> | null>(null);
  const [scratchpadText, setScratchpadText] = useState('');
  const [scratchpadOpen, setScratchpadOpen] = useState(true);
  const [restoredToast, setRestoredToast] = useState(false);
  const draftCheckedRef = useRef(false);

  // Answers & Submission results
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submission, setSubmission] = useState<ExamSubmission | null>(null);
  const [viewMode, setViewMode] = useState<'workspace' | 'dashboard'>('workspace');
  const [gradedResults, setGradedResults] = useState<Record<string, GradedQuestionResult> | null>(null);
  const [postSubmitScripts, setPostSubmitScripts] = useState<
    Record<string, BilingualScriptBlock[] | undefined>
  >({});
  const [modelAnswers, setModelAnswers] = useState<Record<string, string | undefined>>({});

  // Sync mode query param if arriving directly via ?mode=practice|real
  useEffect(() => {
    const qMode = searchParams?.get('mode');
    if (qMode === 'practice' || qMode === 'real') {
      setExamMode(qMode);
    }
  }, [searchParams]);

  // Restore saved preferences from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const savedRatio = Number(window.localStorage.getItem('lexipeak_split_ratio'));
    if (Number.isFinite(savedRatio) && savedRatio >= 22 && savedRatio <= 78) {
      setLeftRatio(savedRatio);
    }
    const savedFont = window.localStorage.getItem('lexipeak_font_scale') as FontScale | null;
    if (savedFont === 'sm' || savedFont === 'md' || savedFont === 'lg') {
      setFontScale(savedFont);
    }
    const savedTheme = window.localStorage.getItem('lexipeak_paper_theme') as PaperTheme | null;
    if (savedTheme === 'light' || savedTheme === 'warm' || savedTheme === 'contrast') {
      setPaperTheme(savedTheme);
    }
    const savedScratchpad = window.localStorage.getItem(`lexipeak_scratchpad_${slug}`);
    if (typeof savedScratchpad === 'string') {
      setScratchpadText(savedScratchpad);
    }
  }, [slug]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFs);
    return () => document.removeEventListener('fullscreenchange', onFs);
  }, []);

  const updateSplitRatio = useCallback((next: number) => {
    const clamped = Math.min(78, Math.max(22, Math.round(next * 10) / 10));
    setLeftRatio(clamped);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('lexipeak_split_ratio', String(clamped));
    }
  }, []);

  const changeFontScale = (dir: -1 | 1) => {
    const order: FontScale[] = ['sm', 'md', 'lg'];
    const idx = order.indexOf(fontScale);
    const next = order[Math.max(0, Math.min(order.length - 1, idx + dir))];
    setFontScale(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('lexipeak_font_scale', next);
    }
  };

  const cyclePaperTheme = () => {
    const order: PaperTheme[] = ['light', 'warm', 'contrast'];
    const next = order[(order.indexOf(paperTheme) + 1) % order.length];
    setPaperTheme(next);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('lexipeak_paper_theme', next);
    }
  };

  const toggleFullscreen = () => {
    if (typeof document === 'undefined') return;
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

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
        const loadedExam = data.exam as ExamContent;
        setLockedState(null);
        setExam(loadedExam);
        if (!draftCheckedRef.current) {
          draftCheckedRef.current = true;
          const draft = loadExamDraft(loadedExam.slug);
          if (draft && (Object.keys(draft.answers || {}).length > 0 || draft.elapsedSec > 0)) {
            setAnswers(draft.answers || {});
            setFlaggedQuestions(draft.flaggedQuestions || {});
            setActiveSecIdx(
              Math.min(Math.max(0, draft.activeSecIdx || 0), Math.max(0, loadedExam.sections.length - 1))
            );
            setActivePartIdx(Math.max(0, draft.activePartIdx || 0));
            setExamMode(draft.examMode === 'practice' ? 'practice' : 'real');
            setShowHints(draft.examMode === 'practice');
            setRemainingSec(
              Number.isFinite(draft.remainingSec) && draft.remainingSec >= 0
                ? draft.remainingSec
                : loadedExam.summary.durationMin * 60
            );
            setElapsedSec(Math.max(0, draft.elapsedSec || 0));
            setSessionStarted(true);
            setRestoredToast(true);
            setTimeout(() => setRestoredToast(false), 5000);
          } else {
            setRemainingSec(loadedExam.summary.durationMin * 60);
          }
        } else {
          setRemainingSec(loadedExam.summary.durationMin * 60);
        }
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

  // Smooth mouse & touch drag handle listeners (22%..78%)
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
      if (!isDraggingRef.current) return;
      isDraggingRef.current = false;
      setIsDragging(false);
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
              'Vui lòng đăng nhập Google để hệ thống chấm điểm tự động và mở khóa Đáp án & Script song ngữ.'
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
          setViewMode('dashboard');
          setRetryOnlyIds(null);
          clearExamDraft(exam.slug);
          awardStudyPoints(50, 'exam_submit');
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

  const setAnswer = useCallback((questionId: string, value: unknown) => {
    setAnswers((prev) => ({ ...prev, [questionId]: value }));
  }, []);

  const toggleFlag = useCallback((questionId: string) => {
    setFlaggedQuestions((prev) => ({ ...prev, [questionId]: !prev[questionId] }));
  }, []);

  const isSlotAnswered = useCallback(
    (slot: BottomSlot): boolean => {
      const val = answers[slot.questionId];
      if (val === undefined || val === null) return false;
      if (Array.isArray(val)) {
        return slot.slotIndex !== undefined ? val.length > slot.slotIndex : val.length > 0;
      }
      if (typeof val === 'object') {
        const obj = val as { line?: string; mistake?: string; correction?: string };
        return Boolean((obj.mistake && obj.mistake.trim()) || (obj.correction && obj.correction.trim()) || (obj.line && obj.line.trim()));
      }
      return String(val).trim().length > 0;
    },
    [answers]
  );

  const scrollToQuestion = useCallback((sIdx: number, pIdx: number, questionId?: string) => {
    setActiveSecIdx(sIdx);
    setActivePartIdx(pIdx);
    setMobilePane('right');
    if (questionId) {
      setFocusedQuestionId(questionId);
      setTimeout(() => {
        const anchor = document.getElementById(`question-anchor-${questionId}`);
        if (anchor) {
          anchor.scrollIntoView({ behavior: 'smooth', block: 'center' });
          const input = anchor.querySelector<HTMLInputElement>('input[type="text"], input[type="number"]');
          if (input && !input.disabled) {
            input.focus({ preventScroll: true });
          }
        }
      }, 60);
    }
  }, []);

  const handleRetryWrong = useCallback(
    (wrongIds: string[]) => {
      if (!exam || wrongIds.length === 0) return;
      awardStudyPoints(20, 'fix_wrong');
      const idSet = new Set(wrongIds);
      setAnswers((prev) => {
        const next = { ...prev };
        wrongIds.forEach((id) => {
          delete next[id];
        });
        return next;
      });
      setRetryOnlyIds(idSet);
      setSubmission(null);
      setGradedResults(null);
      setExamMode('practice');
      setShowHints(true);
      setTimerPaused(false);
      setElapsedSec(0);
      setRemainingSec(exam.summary.durationMin * 60);
      setViewMode('workspace');

      // Jump to first part containing a wrong question
      for (let sIdx = 0; sIdx < exam.sections.length; sIdx++) {
        for (let pIdx = 0; pIdx < exam.sections[sIdx].parts.length; pIdx++) {
          const hit = exam.sections[sIdx].parts[pIdx].questions.find((q) => idSet.has(q.id));
          if (hit) {
            scrollToQuestion(sIdx, pIdx, hit.id);
            return;
          }
        }
      }
    },
    [exam, scrollToQuestion]
  );

  const handleRetryAll = useCallback(() => {
    if (!exam) return;
    clearExamDraft(exam.slug);
    setAnswers({});
    setFlaggedQuestions({});
    setRetryOnlyIds(null);
    setSubmission(null);
    setGradedResults(null);
    setViewMode('workspace');
    setActiveSecIdx(0);
    setActivePartIdx(0);
    setElapsedSec(0);
    setRemainingSec(exam.summary.durationMin * 60);
    setTimerPaused(false);
    setSessionStarted(false);
  }, [exam]);

  // Persistent exam-wide audio section (so audio stays mounted & playing across tab switches)
  const audioSection = useMemo(
    () => exam?.sections.find((s) => Boolean(s.audioUrl)) || null,
    [exam]
  );

  const activeSection: ExamSection | null = exam ? exam.sections[activeSecIdx] || exam.sections[0] : null;
  const activePart: ExamPart | null = activeSection ? activeSection.parts[activePartIdx] || activeSection.parts[0] : null;

  const { groups: activeGroups, passageMovedToRight } = useMemo(() => {
    if (!activePart) return { groups: [], passageMovedToRight: false };
    return buildPartQuestionGroups(activePart, retryOnlyIds);
  }, [activePart, retryOnlyIds]);

  const partSlotsMap = useMemo(() => {
    const map: Record<string, BottomSlot[]> = {};
    if (!exam) return map;
    let writingIdx = 1;
    exam.sections.forEach((sec, sIdx) => {
      sec.parts.forEach((part, pIdx) => {
        const list: BottomSlot[] = [];
        part.questions.forEach((q) => {
          if (retryOnlyIds && !retryOnlyIds.has(q.id)) return;
          if (q.type === 'multi-select' && q.endNumber && q.endNumber >= q.number) {
            for (let n = q.number; n <= q.endNumber; n++) {
              list.push({
                label: String(n),
                questionId: q.id,
                sectionIdx: sIdx,
                partIdx: pIdx,
                slotIndex: n - q.number,
              });
            }
          } else if (q.type === 'writing') {
            list.push({
              label: `W${writingIdx++}`,
              questionId: q.id,
              sectionIdx: sIdx,
              partIdx: pIdx,
            });
          } else {
            list.push({
              label: String(q.number),
              questionId: q.id,
              sectionIdx: sIdx,
              partIdx: pIdx,
            });
          }
        });
        map[part.id] = list;
      });
    });
    return map;
  }, [exam, retryOnlyIds]);

  const allFlatSlots = useMemo(() => {
    const flat: BottomSlot[] = [];
    if (!exam) return flat;
    exam.sections.forEach((sec) => {
      sec.parts.forEach((part) => {
        const list = partSlotsMap[part.id];
        if (list) flat.push(...list);
      });
    });
    return flat;
  }, [exam, partSlotsMap]);

  const totalAnsweredCount = useMemo(
    () => allFlatSlots.filter((s) => isSlotAnswered(s)).length,
    [allFlatSlots, isSlotAnswered]
  );

  const overallAnsweredPct =
    allFlatSlots.length > 0 ? Math.round((totalAnsweredCount / allFlatSlots.length) * 100) : 0;

  // Debounced Zero-Loss Auto-Save into localStorage (lexipeak_draft_${slug})
  const latestDraftPayloadRef = useRef<{
    exam: ExamContent;
    examMode: ExamSessionMode;
    answers: Record<string, unknown>;
    flaggedQuestions: Record<string, boolean>;
    activeSecIdx: number;
    activePartIdx: number;
    remainingSec: number;
    elapsedSec: number;
    answeredCount: number;
    totalCount: number;
  } | null>(null);

  useEffect(() => {
    if (!exam || !sessionStarted || submission) {
      latestDraftPayloadRef.current = null;
      return;
    }
    const payload = {
      exam,
      examMode,
      answers,
      flaggedQuestions,
      activeSecIdx,
      activePartIdx,
      remainingSec,
      elapsedSec,
      answeredCount: totalAnsweredCount,
      totalCount: allFlatSlots.length,
    };
    latestDraftPayloadRef.current = payload;

    const timer = window.setTimeout(() => {
      saveExamDraft({
        slug: payload.exam.slug,
        title: payload.exam.summary.title,
        examMode: payload.examMode,
        answers: payload.answers,
        flaggedQuestions: payload.flaggedQuestions,
        activeSecIdx: payload.activeSecIdx,
        activePartIdx: payload.activePartIdx,
        remainingSec: payload.remainingSec,
        elapsedSec: payload.elapsedSec,
        answeredCount: payload.answeredCount,
        totalCount: payload.totalCount,
        updatedAt: new Date().toISOString(),
      });
    }, 600);

    return () => window.clearTimeout(timer);
  }, [
    exam,
    sessionStarted,
    submission,
    examMode,
    answers,
    flaggedQuestions,
    activeSecIdx,
    activePartIdx,
    remainingSec,
    elapsedSec,
    totalAnsweredCount,
    allFlatSlots.length,
  ]);

  useEffect(() => {
    const flush = () => {
      const p = latestDraftPayloadRef.current;
      if (!p) return;
      saveExamDraft({
        slug: p.exam.slug,
        title: p.exam.summary.title,
        examMode: p.examMode,
        answers: p.answers,
        flaggedQuestions: p.flaggedQuestions,
        activeSecIdx: p.activeSecIdx,
        activePartIdx: p.activePartIdx,
        remainingSec: p.remainingSec,
        elapsedSec: p.elapsedSec,
        answeredCount: p.answeredCount,
        totalCount: p.totalCount,
        updatedAt: new Date().toISOString(),
      });
    };
    window.addEventListener('pagehide', flush);
    return () => window.removeEventListener('pagehide', flush);
  }, []);

  // Keyboard shortcuts: Alt+ArrowLeft / Alt+ArrowRight (prev/next question), Alt+F (flag current)
  useEffect(() => {
    if (!sessionStarted || submission || viewMode !== 'workspace' || allFlatSlots.length === 0) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        const currentIdx = focusedQuestionId
          ? allFlatSlots.findIndex((s) => s.questionId === focusedQuestionId)
          : -1;
        const delta = e.key === 'ArrowRight' ? 1 : -1;
        let nextIdx = currentIdx === -1 ? 0 : currentIdx + delta;
        if (nextIdx < 0) nextIdx = 0;
        if (nextIdx >= allFlatSlots.length) nextIdx = allFlatSlots.length - 1;
        const target = allFlatSlots[nextIdx];
        if (target) {
          scrollToQuestion(target.sectionIdx, target.partIdx, target.questionId);
        }
      } else if (e.key.toLowerCase() === 'f') {
        e.preventDefault();
        const targetId = focusedQuestionId || activePart?.questions[0]?.id;
        if (targetId) {
          toggleFlag(targetId);
        }
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    sessionStarted,
    submission,
    viewMode,
    allFlatSlots,
    focusedQuestionId,
    activePart,
    scrollToQuestion,
    toggleFlag,
  ]);

  const themeClass =
    paperTheme === 'contrast'
      ? 'exam-theme-contrast'
      : paperTheme === 'warm'
      ? 'exam-theme-warm'
      : 'exam-theme-light';

  const fontSizeClass =
    fontScale === 'sm' ? 'text-[13px]' : fontScale === 'lg' ? 'text-[16.5px]' : 'text-[14.5px]';

  /* ---------- LOADING & ERROR ---------- */
  if (loadingExam) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center bg-[#F5F7FB] text-center">
        <div className="h-9 w-9 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600" />
        <p className="mt-3 text-sm font-semibold text-slate-600">
          Đang khởi tạo phòng thi CD-IELTS LexiPeak...
        </p>
      </div>
    );
  }

  if (fetchError) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#F5F7FB] p-4">
        <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm">
          <p className="text-sm font-bold text-rose-700">{fetchError}</p>
          <Link
            href="/"
            className="mt-4 inline-block rounded-xl bg-indigo-600 px-4 py-2 text-xs font-bold text-white"
          >
            ← Quay về Kho đề thi
          </Link>
        </div>
      </div>
    );
  }

  /* ---------- MINIMAL CHROME HEADER FOR LOCKED / PRE-EXAM ---------- */
  const renderMinimalBackHeader = () => (
    <header className="flex h-12 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4">
      <div className="flex items-center gap-2.5">
        <Link
          href="/"
          className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-bold text-slate-600 hover:bg-slate-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Kho đề thi
        </Link>
        <span className="h-4 w-px bg-slate-200" />
        <span className="inline-flex h-6 w-6 items-center justify-center rounded-md bg-indigo-600 font-mono text-[10px] font-extrabold text-white">
          LP
        </span>
        <span className="text-xs font-bold text-slate-900 hidden sm:inline">
          LexiPeak Practice Studio
        </span>
      </div>
    </header>
  );

  /* ---------- VIP LOCK SCREEN ---------- */
  if (lockedState?.locked && lockedState.summary) {
    const s = lockedState.summary;
    return (
      <div className="min-h-screen w-full flex flex-col bg-[#F5F7FB]">
        {renderMinimalBackHeader()}
        <div className="mx-auto w-full max-w-3xl px-4 py-10 sm:px-6">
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
                {!user && (
                  <button
                    type="button"
                    id="locked-exam-signin-btn"
                    onClick={openAuthModal}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-indigo-700"
                  >
                    <LogIn className="h-4 w-4" />
                    Đăng nhập tài khoản
                  </button>
                )}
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
      </div>
    );
  }

  if (!exam || !activeSection || !activePart) return null;

  /* ---------- PRE-EXAM "HƯỚNG DẪN TRƯỚC KHI LÀM BÀI" ---------- */
  if (!sessionStarted) {
    return (
      <div className="min-h-screen w-full flex flex-col bg-[#F5F7FB]">
        {renderMinimalBackHeader()}
        <div className="mx-auto flex-1 w-full max-w-4xl px-4 py-8 sm:px-6 flex items-center">
          <div className="w-full rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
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
              <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-500">
                Hướng dẫn trước khi làm bài — Chọn chế độ phòng thi CD-IELTS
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
                      (vàng &lt; 15:00, đỏ &lt; 05:00, tự nộp khi hết giờ).
                    </li>
                    <li>• Ẩn toàn bộ gợi ý, đáp án và Script song ngữ đến khi nộp bài.</li>
                    <li>• Quy tắc nghe thực chiến (Part 1–2: 1 lần · Part 3–4: 2 lần).</li>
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
                    <li>• Tạm dừng / Tiếp tục đồng hồ bất cứ lúc nào.</li>
                    <li>• Tua tự do Audio (-10s / +10s) & tốc độ 0.85x · 1.0x · 1.15x.</li>
                    <li>• Bật/tắt Gợi ý tư duy & Dàn ý bài viết trong lúc làm.</li>
                  </ul>
                </button>
              </div>
            </div>

            {/* Suggested Time-Allocation Bar for 180-min full exams */}
            {exam.summary.durationMin >= 120 && (
              <div className="rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 space-y-2">
                <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-800">
                  Phân bổ thời gian khuyến nghị ({exam.summary.durationMin} phút)
                </div>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-200">
                  <div className="bg-indigo-600" style={{ width: '17%' }} title="Listening ~30p" />
                  <div className="bg-sky-500" style={{ width: '14%' }} title="Use of English ~25p" />
                  <div className="bg-emerald-500" style={{ width: '41%' }} title="Reading ~75p" />
                  <div className="bg-amber-500" style={{ width: '28%' }} title="Writing ~50p" />
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-semibold text-slate-600">
                  <span><strong className="text-indigo-700">I. Listening</strong> ~30p</span>
                  <span><strong className="text-sky-700">II.1 Use of English</strong> ~25p</span>
                  <span><strong className="text-emerald-700">II.2 Reading</strong> ~75p</span>
                  <span><strong className="text-amber-700">III. Writing</strong> ~50p</span>
                </div>
              </div>
            )}

            {/* Pre-Flight Sound Check + Eye-Comfort & Typography Selector */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 rounded-xl border border-slate-200 bg-slate-50/70 p-3.5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-extrabold text-slate-800">Kiểm tra tai nghe / loa</div>
                  <div className="text-[11px] text-slate-500">Phát âm thanh mẫu WebAudio trước khi thi</div>
                </div>
                <button
                  type="button"
                  id="pre-exam-sound-check-btn"
                  onClick={playWebAudioSoundCheck}
                  className={`inline-flex shrink-0 items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-extrabold transition ${
                    soundChecking
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'bg-white text-indigo-700 ring-1 ring-indigo-200 hover:bg-indigo-50'
                  }`}
                >
                  <Volume2 className={`h-4 w-4 ${soundChecking ? 'animate-bounce' : ''}`} />
                  {soundChecking ? 'Đang phát...' : 'Kiểm tra loa'}
                </button>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 border-t sm:border-t-0 sm:border-l border-slate-200 pt-2.5 sm:pt-0 sm:pl-3.5">
                <div className="flex items-center gap-1">
                  {(
                    [
                      { id: 'light', label: 'Sáng' },
                      { id: 'warm', label: 'Giấy ấm' },
                      { id: 'contrast', label: 'Tối' },
                    ] as const
                  ).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setPaperTheme(t.id);
                        if (typeof window !== 'undefined') window.localStorage.setItem('lexipeak_paper_theme', t.id);
                      }}
                      className={`rounded-lg px-2.5 py-1 text-[11px] font-bold transition ${
                        paperTheme === t.id
                          ? 'bg-indigo-600 text-white'
                          : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-1 rounded-lg bg-white p-0.5 ring-1 ring-slate-200 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setPassageFont('serif')}
                    className={`rounded px-2 py-0.5 font-serif-academic ${
                      passageFont === 'serif' ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    Serif
                  </button>
                  <button
                    type="button"
                    onClick={() => setPassageFont('sans')}
                    className={`rounded px-2 py-0.5 ${
                      passageFont === 'sans' ? 'bg-slate-900 text-white' : 'text-slate-600'
                    }`}
                  >
                    Sans
                  </button>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 border-t border-slate-100 pt-4">
              <div className="text-xs text-slate-500">
                Bôi đen bất kỳ từ/cụm từ nào ở <strong>cả 2 bên màn hình</strong> để Highlight, Ghi chú &amp; <strong>+ Lưu SRS</strong>.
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
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  /* ---------- ACTIVE FULL-VIEWPORT CD-IELTS STUDIO ---------- */
  const timerColorClass =
    remainingSec < 300
      ? 'bg-rose-600 text-white animate-pulse'
      : remainingSec < 900
      ? 'bg-amber-500 text-white'
      : paperTheme === 'contrast'
      ? 'bg-indigo-600 text-white'
      : 'bg-slate-900 text-white';

  const showSectionAudioStrip = exam.sections.length > 1 || Boolean(audioSection);
  const currentPartSlots = partSlotsMap[activePart.id] || [];

  const goPrevPart = () => {
    if (activePartIdx > 0) {
      setActivePartIdx((p) => p - 1);
    } else if (activeSecIdx > 0) {
      const prevSec = exam.sections[activeSecIdx - 1];
      setActiveSecIdx((s) => s - 1);
      setActivePartIdx(prevSec.parts.length - 1);
    }
  };

  const goNextPart = () => {
    if (activePartIdx < activeSection.parts.length - 1) {
      setActivePartIdx((p) => p + 1);
    } else if (activeSecIdx < exam.sections.length - 1) {
      setActiveSecIdx((s) => s + 1);
      setActivePartIdx(0);
    }
  };

  const normalizedPassage = normalizePartPassage(activePart);
  const hasLeftPassage =
    Boolean(normalizedPassage.length > 0 && !passageMovedToRight) ||
    Boolean(activePart.numberedLines?.length) ||
    Boolean(activePart.sentenceChoices?.length) ||
    Boolean(activePart.missingParagraphs?.length) ||
    Boolean(activePart.populationTable?.length) ||
    Boolean(submission && postSubmitScripts[activePart.id]);

  const isListeningPart = Boolean(activeSection.audioUrl || activePart.listenRule || postSubmitScripts[activePart.id]);
  const activeScriptSegments: ScriptSegment[] = submission
    ? buildScriptSegments(activePart.id, postSubmitScripts[activePart.id], activePart.audioStartHint)
    : [];

  const handlePlaySegment = (seg: ScriptSegment) => {
    setLoopSegmentId(null);
    audioBarRef.current?.seekAndPlay(seg.startSec, null);
  };

  const handleToggleLoopSegment = (seg: ScriptSegment) => {
    if (loopSegmentId === seg.id) {
      setLoopSegmentId(null);
      audioBarRef.current?.clearLoop();
    } else {
      setLoopSegmentId(seg.id);
      audioBarRef.current?.seekAndPlay(seg.startSec, { start: seg.startSec, end: seg.endSec });
    }
  };

  const handlePlayEvidenceForQuestion = (qNum: number) => {
    const seg = findSegmentForQuestion(activeScriptSegments, qNum);
    if (!seg) return;
    setMobilePane('left');
    document.getElementById(`script-seg-${seg.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    if (audioSection?.audioUrl) {
      handlePlaySegment(seg);
    }
  };

  const handleScrollToScriptForQuestion = (qNum: number) => {
    const seg = findSegmentForQuestion(activeScriptSegments, qNum);
    setMobilePane('left');
    if (seg) {
      document.getElementById(`script-seg-${seg.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    } else {
      document.getElementById(`interactive-script-${activePart.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  const handleJumpToPassageRef = (ref: { paragraphIndex: number | null; lineNumber: number | null; label: string | null }) => {
    setMobilePane('left');
    let targetId: string | null = null;
    if (ref.lineNumber !== null) {
      targetId = `passage-line-${activePart.id}-${ref.lineNumber}`;
    } else if (ref.paragraphIndex !== null) {
      targetId = `passage-para-${activePart.id}-${ref.paragraphIndex}`;
    }
    if (!targetId) return;
    const el = document.getElementById(targetId);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setPulsedPassageId(targetId);
      setTimeout(() => setPulsedPassageId((cur) => (cur === targetId ? null : cur)), 2100);
    }
  };

  return (
    <div className={`flex h-screen w-full max-w-none flex-col overflow-hidden ${themeClass}`}>
      {/* 1. SINGLE ULTRA-SLIM TOP HEADER (h-12 / 48px) */}
      <header className="exam-chrome flex h-12 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-white px-2.5 sm:px-4">
        {/* Left: Back + LP badge + Exam Title */}
        <div className="flex min-w-0 items-center gap-2">
          <Link
            href="/"
            title="Quay lại Kho đề thi"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-indigo-600 font-mono text-[11px] font-extrabold text-white shadow-2xs">
            LP
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-xs sm:text-sm font-extrabold leading-tight">
              {exam.summary.title}
            </h1>
            <div className="hidden sm:flex items-center gap-1.5 text-[10px] font-semibold text-slate-500">
              <span>{exam.summary.questionCount} câu</span>
              <span>·</span>
              <span>{examMode === 'real' ? 'Thi Thật' : 'Luyện Tập'}</span>
            </div>
          </div>
          {retryOnlyIds && (
            <span className="hidden md:inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-900">
              <RotateCcw className="h-3 w-3" />
              Làm lại {retryOnlyIds.size} câu sai
              <button
                type="button"
                onClick={() => setRetryOnlyIds(null)}
                title="Hiện toàn bộ câu hỏi"
                className="ml-0.5 hover:text-amber-950"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>

        {/* Center: Countdown Timer + Practice Controls */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div
            className={`inline-flex h-8 items-center gap-1.5 rounded-lg px-2.5 sm:px-3 font-mono text-xs font-extrabold tabular-nums ${timerColorClass}`}
          >
            <Clock className="h-3.5 w-3.5" />
            <span id="cbt-countdown-display">{formatHhMmSs(remainingSec)}</span>
            {examMode === 'practice' && !submission && (
              <button
                type="button"
                id="practice-pause-timer-btn"
                onClick={() => setTimerPaused((p) => !p)}
                title={timerPaused ? 'Tiếp tục đồng hồ' : 'Tạm dừng đồng hồ'}
                className="ml-0.5 inline-flex h-5 w-5 items-center justify-center rounded bg-white/20 hover:bg-white/30"
              >
                {timerPaused ? <Play className="h-3 w-3" /> : <Pause className="h-3 w-3" />}
              </button>
            )}
          </div>

          {examMode === 'practice' && !submission && (
            <>
              <button
                type="button"
                id="toggle-practice-hints-btn"
                onClick={() => setShowHints((v) => !v)}
                title="Bật/tắt gợi ý tư duy"
                className={`hidden sm:inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11px] font-bold transition ${
                  showHints
                    ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Lightbulb className="h-3.5 w-3.5" />
                <span className="hidden lg:inline">Gợi ý</span>
              </button>
              <div className="hidden sm:block">
                <FocusAmbienceControl compact />
              </div>
            </>
          )}
        </div>

        {/* Right: A-/A+, Paper/Contrast, Fullscreen, Submit / Results */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
          <div className="hidden md:flex items-center rounded-lg border border-slate-200 bg-slate-50/80 p-0.5">
            <button
              type="button"
              id="font-dec-btn"
              onClick={() => changeFontScale(-1)}
              disabled={fontScale === 'sm'}
              title="Giảm cỡ chữ"
              className="rounded px-1.5 py-0.5 text-[11px] font-extrabold text-slate-700 hover:bg-white disabled:opacity-35"
            >
              A-
            </button>
            <button
              type="button"
              id="font-inc-btn"
              onClick={() => changeFontScale(1)}
              disabled={fontScale === 'lg'}
              title="Tăng cỡ chữ"
              className="rounded px-1.5 py-0.5 text-[11px] font-extrabold text-slate-700 hover:bg-white disabled:opacity-35"
            >
              A+
            </button>
          </div>

          <button
            type="button"
            id="passage-font-toggle-btn"
            onClick={() => setPassageFont((f) => (f === 'serif' ? 'sans' : 'serif'))}
            title="Chuyển font bài đọc (Serif / Sans)"
            className="hidden lg:inline-flex h-8 items-center rounded-lg border border-slate-200 bg-white px-2 text-[11px] font-bold text-slate-700 hover:bg-slate-100"
          >
            <span className={passageFont === 'serif' ? 'font-serif-academic' : ''}>
              {passageFont === 'serif' ? 'Serif' : 'Sans'}
            </span>
          </button>

          <button
            type="button"
            id="paper-theme-toggle-btn"
            onClick={cyclePaperTheme}
            title={`Nền giấy hiện tại: ${
              paperTheme === 'light' ? 'Trắng sáng' : paperTheme === 'warm' ? 'Giấy ấm (Warm Paper)' : 'Tương phản cao'
            } — bấm để đổi`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
          >
            <Sun className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            id="fullscreen-toggle-btn"
            onClick={toggleFullscreen}
            title={isFullscreen ? 'Thoát toàn màn hình' : 'Toàn màn hình'}
            className="hidden sm:inline-flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-700 hover:bg-slate-100"
          >
            {isFullscreen ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>

          {!submission ? (
            <button
              type="button"
              id="submit-exam-btn"
              disabled={submitting}
              onClick={() => handleSubmitExam(false)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 sm:px-3.5 text-xs font-extrabold text-white shadow-2xs transition hover:bg-emerald-700 disabled:opacity-60"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{submitting ? 'Đang chấm...' : 'Nộp bài'}</span>
            </button>
          ) : (
            <button
              type="button"
              id="toggle-result-dashboard-btn"
              onClick={() => setViewMode((v) => (v === 'dashboard' ? 'workspace' : 'dashboard'))}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-indigo-600 px-3 text-xs font-extrabold text-white shadow-2xs hover:bg-indigo-700"
            >
              {viewMode === 'dashboard' ? (
                <>
                  <BookOpen className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Xem bài làm</span>
                </>
              ) : (
                <>
                  <BarChart3 className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">
                    Kết quả {submission.score.toFixed(1)}/{submission.maxScore.toFixed(1)}
                  </span>
                </>
              )}
            </button>
          )}
        </div>
      </header>

      {/* 2. SLIM INTEGRATED SECTION + PERSISTENT INLINE AUDIO STRIP (h-10 / 40px) */}
      {showSectionAudioStrip && viewMode === 'workspace' && (
        <div className="exam-chrome flex h-10 shrink-0 items-center justify-between gap-2 border-b border-slate-200 bg-slate-50/90 px-2.5 sm:px-4 overflow-x-auto">
          <div className="flex shrink-0 items-center gap-1">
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
                  className={`whitespace-nowrap rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? 'bg-indigo-600 text-white shadow-2xs'
                      : 'text-slate-600 hover:bg-slate-200/80'
                  }`}
                >
                  {sec.title}
                </button>
              );
            })}
          </div>

          {audioSection && audioSection.audioUrl && (
            <div className="shrink-0 pl-2">
              <ListeningAudioBar
                ref={audioBarRef}
                audioUrl={audioSection.audioUrl}
                fallbackDriveUrl={audioSection.fallbackDriveUrl}
                audioDurationLabel={audioSection.audioDurationLabel}
                examMode={examMode}
                submitted={Boolean(submission)}
                listenRule={activePart.listenRule}
                audioStartHint={activePart.audioStartHint}
                chapters={audioSection.parts.length >= 4 ? AN_GIANG_AUDIO_CHAPTERS : undefined}
                onPlaybackSync={(sec, playing) => {
                  setCurrentAudioSec(sec);
                  setIsAudioPlaying(playing);
                }}
              />
            </div>
          )}
        </div>
      )}

      {submitError && (
        <div
          role="alert"
          className="shrink-0 border-b border-rose-200 bg-rose-50 px-4 py-2 text-center text-xs font-semibold text-rose-700"
        >
          {submitError}
        </div>
      )}

      {/* POST-SUBMISSION RESULT DASHBOARD VIEW */}
      {submission && gradedResults && viewMode === 'dashboard' ? (
        <div className="flex-1 min-h-0 overflow-y-auto studio-scroll bg-[#F5F7FB]">
          <ExamResultDashboard
            exam={exam}
            submission={submission}
            gradedResults={gradedResults}
            onRetryWrong={handleRetryWrong}
            onRetryAll={handleRetryAll}
            onOpenReview={(sIdx, pIdx, qId) => {
              setViewMode('workspace');
              if (sIdx !== undefined && pIdx !== undefined) {
                scrollToQuestion(sIdx, pIdx, qId);
              }
            }}
          />
        </div>
      ) : (
        <>
          {/* Mobile Pane Switcher (< lg) */}
          <div className="flex lg:hidden shrink-0 border-b border-slate-200 bg-white">
            <button
              type="button"
              onClick={() => setMobilePane('left')}
              className={`flex-1 py-2 text-xs font-bold border-b-2 transition ${
                mobilePane === 'left'
                  ? 'border-indigo-600 text-indigo-700 bg-indigo-50/40'
                  : 'border-transparent text-slate-500'
              }`}
            >
              Đề bài / Bài đọc
            </button>
            <button
              type="button"
              onClick={() => setMobilePane('right')}
              className={`flex-1 py-2 text-xs font-bold border-b-2 transition ${
                mobilePane === 'right'
                  ? 'border-indigo-600 text-indigo-700 bg-indigo-50/40'
                  : 'border-transparent text-slate-500'
              }`}
            >
              Phiếu trả lời
            </button>
          </div>

          {/* 3. EDGE-TO-EDGE FULL-WIDTH DRAGGABLE 2-SIDE WORKSPACE */}
          <div
            ref={splitContainerRef}
            className={`flex-1 min-h-0 flex w-full overflow-hidden ${fontSizeClass}`}
          >
            {/* LEFT PANE */}
            <HighlightablePane
              style={{ ['--left-pane-w' as string]: `${leftRatio}%` }}
              className={`exam-pane studio-scroll h-full overflow-y-auto px-5 py-5 sm:px-7 sm:py-6 space-y-5 ${
                mobilePane === 'left' ? 'block w-full' : 'hidden'
              } lg:block lg:shrink-0 lg:w-[var(--left-pane-w)]`}
            >
              <div
                style={{ width: undefined }}
                className="space-y-4"
              >
                <div className="border-b border-slate-200/80 pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="rounded bg-indigo-50 px-2 py-0.5 text-[11px] font-extrabold text-indigo-700">
                      {activePart.pointsLabel}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] text-slate-400">
                        Bôi đen văn bản để Highlight / Note
                      </span>
                      <ClearHighlightsButton />
                    </div>
                  </div>
                  <h2 className="mt-1.5 text-[1.15em] font-extrabold">{activePart.title}</h2>
                  {activePart.subtitle && (
                    <p className="text-xs font-semibold text-slate-500">{activePart.subtitle}</p>
                  )}
                  <HighlightableText
                    blockId={`inst-${activePart.id}`}
                    text={activePart.instructions}
                    as="p"
                    className="mt-2 exam-surface-card rounded-lg bg-slate-50 p-3 text-[0.88em] leading-relaxed text-slate-700 ring-1 ring-slate-200/70"
                  />
                </div>

                {/* Audio Start Hint for Listening parts */}
                {activePart.audioStartHint && (
                  <div className="rounded-lg border border-indigo-200/80 bg-indigo-50/50 px-3 py-2 text-xs text-indigo-900">
                    <strong>Mốc Audio:</strong> {activePart.audioStartHint}
                    {activePart.listenRule && examMode === 'real' && !submission && (
                      <span className="ml-2 font-bold text-amber-800">
                        · Quy định: {activePart.listenRule === 'once' ? 'Nghe 1 lần' : 'Nghe 2 lần'}
                      </span>
                    )}
                  </div>
                )}

                {/* Interactive Word Box prominently in Left Pane (Q46-50), dimming/checking off used root words */}
                {activePart.wordBox && activePart.wordBox.length > 0 && (
                  <div
                    id="left-interactive-word-box"
                    className="exam-surface-card rounded-xl border-2 border-indigo-200 bg-indigo-50/35 p-4 space-y-2.5"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-800">
                        Word Box (Tự động gạch mờ từ đã dùng)
                      </div>
                      <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] font-bold text-slate-600 ring-1 ring-slate-200">
                        {activePart.wordBox.length} từ gốc
                      </span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-2">
                      {activePart.wordBox.map((w) => {
                        const isBioExample = w.toUpperCase() === 'BIOLOGY';
                        const isUsed = isBioExample || isWordBoxRootUsed(w, answers, activePart);
                        return (
                          <div
                            key={w}
                            className={`flex items-center justify-between gap-2 rounded-lg border px-3 py-2 font-mono text-xs font-extrabold transition ${
                              isBioExample
                                ? 'border-slate-200 bg-slate-100/80 text-slate-400 line-through'
                                : isUsed
                                ? 'border-emerald-300 bg-emerald-50/80 text-emerald-800 line-through opacity-75'
                                : 'border-slate-300 bg-white text-slate-900 shadow-2xs'
                            }`}
                          >
                            <span>
                              {w}
                              {isBioExample && (
                                <span className="ml-1.5 text-[10px] font-semibold text-slate-500 no-underline inline-block">
                                  (0 → biological)
                                </span>
                              )}
                            </span>
                            {isUsed && (
                              <Check className="h-3.5 w-3.5 shrink-0 text-emerald-600 no-underline" />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Normalized Reading / Reference Passage (supports passage:[{label,text|sentences}] AND passageParagraphs) */}
                {normalizedPassage.length > 0 && !passageMovedToRight && (
                  <div className="space-y-3.5">
                    {activePart.passageTitle && (
                      <h3 className="text-[1.08em] font-extrabold tracking-tight">
                        {activePart.passageTitle}
                      </h3>
                    )}
                    <div
                      className={`space-y-4 leading-[1.82] ${
                        passageFont === 'serif' ? 'font-serif-academic text-[1.06em]' : ''
                      }`}
                    >
                      {normalizedPassage.map((item, pIdx) => {
                        const paraId = `passage-para-${activePart.id}-${pIdx}`;
                        return (
                          <div
                            key={`${activePart.id}-p-${pIdx}`}
                            id={paraId}
                            className={`flex items-start gap-2.5 p-1 -m-1 transition ${
                              pulsedPassageId === paraId ? 'passage-pulse' : ''
                            }`}
                          >
                            {item.label && (
                              <span className="mt-1 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-indigo-600 font-mono text-xs font-extrabold text-white shadow-2xs">
                                {item.label}
                              </span>
                            )}
                            <HighlightableText
                              blockId={`left-${activePart.id}-p-${pIdx}`}
                              text={item.text}
                              as="p"
                              className="flex-1 text-justify"
                            />
                          </div>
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

                {/* If Cloze passage moved to Right for inline inputs, show crisp title & strategy note */}
                {passageMovedToRight && (
                  <div className="exam-surface-card rounded-xl border border-indigo-100 bg-indigo-50/40 p-3.5 space-y-1.5 text-xs text-slate-700">
                    <div className="font-extrabold text-indigo-800">
                      {activePart.passageTitle || activePart.title}
                    </div>
                    <p>
                      Đoạn văn đã được tích hợp <strong>ô nhập liệu trực tiếp (Inline Cloze)</strong> bên phải. Nhấn <kbd className="rounded border border-slate-300 bg-white px-1 py-0.5 font-mono text-[10px]">Enter</kbd> để nhảy nhanh sang ô trống kế tiếp!
                    </p>
                    {activePart.passageSource && (
                      <p className="italic text-slate-500">Nguồn: {activePart.passageSource}</p>
                    )}
                  </div>
                )}

                {/* Numbered Lines for Error Correction (Q51-55) */}
                {activePart.numberedLines && (
                  <div className="space-y-3">
                    <div className="exam-surface-card overflow-hidden rounded-xl border border-slate-300 bg-white divide-y divide-slate-100">
                      {activePart.numberedLines.map((ln) => (
                        <div key={ln.lineNumber} className="flex items-baseline gap-3 px-3.5 py-2 leading-relaxed">
                          <span className="w-7 shrink-0 select-none text-right font-mono text-xs font-extrabold text-indigo-600">
                            {ln.lineNumber}
                          </span>
                          <HighlightableText
                            blockId={`left-${activePart.id}-ln-${ln.lineNumber}`}
                            text={ln.text}
                            as="span"
                          />
                        </div>
                      ))}
                    </div>
                    {activePart.exampleRow && (
                      <div className="exam-surface-card rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
                        <strong>Ví dụ (0):</strong> Line{' '}
                        <code className="font-mono font-bold">{activePart.exampleRow.line}</code> ·{' '}
                        <code className="font-mono font-bold text-rose-700">
                          {activePart.exampleRow.mistake}
                        </code>{' '}
                        →{' '}
                        <code className="font-mono font-bold text-emerald-700">
                          {activePart.exampleRow.correction}
                        </code>
                      </div>
                    )}
                  </div>
                )}

                {/* Reference Sentence Choices / Missing Paragraphs */}
                {activePart.sentenceChoices && (
                  <div className="space-y-2">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Văn bản tham khảo (Câu A–H)
                    </div>
                    {activePart.sentenceChoices.map((item) => (
                      <div key={item.label} className="flex items-start gap-2 text-[0.9em] leading-relaxed">
                        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-indigo-100 font-mono text-[11px] font-extrabold text-indigo-800">
                          {item.label}
                        </span>
                        <HighlightableText
                          blockId={`left-${activePart.id}-sc-${item.label}`}
                          text={item.text}
                          as="span"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {activePart.missingParagraphs && (
                  <div className="space-y-2.5">
                    <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                      Missing Paragraphs (A–G)
                    </div>
                    {activePart.missingParagraphs.map((mp) => (
                      <div key={mp.label} className="text-[0.9em] leading-relaxed">
                        <span className="mr-2 inline-flex h-5 w-5 items-center justify-center rounded bg-indigo-600 font-mono text-[11px] font-extrabold text-white">
                          {mp.label}
                        </span>
                        <HighlightableText
                          blockId={`left-${activePart.id}-mp-${mp.label}`}
                          text={mp.text}
                          as="span"
                        />
                      </div>
                    ))}
                  </div>
                )}

                {/* Writing Population Table */}
                {activePart.populationTable && (
                  <div className="exam-surface-card overflow-hidden rounded-xl border border-slate-300 bg-white">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-slate-300 bg-indigo-600 text-white">
                        <tr>
                          <th className="px-3 py-2 font-extrabold">#</th>
                          <th className="px-3 py-2 font-extrabold">2019 Country</th>
                          <th className="px-3 py-2 font-extrabold text-right">2019 (M)</th>
                          <th className="px-3 py-2 font-extrabold border-l border-indigo-500">
                            2100 Projection
                          </th>
                          <th className="px-3 py-2 font-extrabold text-right">2100 (M)</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-200">
                        {activePart.populationTable.map((row) => (
                          <tr key={row.rank} className="hover:bg-slate-50">
                            <td className="px-3 py-1.5 font-mono font-bold text-slate-400">
                              {row.rank}
                            </td>
                            <td className="px-3 py-1.5 font-semibold">{row.country2019}</td>
                            <td className="px-3 py-1.5 text-right font-mono font-bold">
                              {row.pop2019}
                            </td>
                            <td className="px-3 py-1.5 border-l border-slate-200 font-semibold">
                              {row.country2100}
                            </td>
                            <td className="px-3 py-1.5 text-right font-mono font-bold text-indigo-700">
                              {row.pop2100}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                {/* Post-Submit Unlocked Interactive Click-to-Play Bilingual Script */}
                {submission && activeScriptSegments.length > 0 && (
                  <InteractiveListeningScript
                    partId={activePart.id}
                    segments={activeScriptSegments}
                    currentAudioSec={currentAudioSec}
                    isAudioPlaying={isAudioPlaying}
                    loopSegmentId={loopSegmentId}
                    hasRealAudio={Boolean(audioSection?.audioUrl)}
                    onPlaySegment={handlePlaySegment}
                    onToggleLoopSegment={handleToggleLoopSegment}
                    onJumpToQuestionNumber={(qNum) => {
                      const q = activePart.questions.find(
                        (item) =>
                          item.number === qNum ||
                          (item.endNumber !== undefined && qNum >= item.number && qNum <= item.endNumber)
                      );
                      if (q) scrollToQuestion(activeSecIdx, activePartIdx, q.id);
                    }}
                  />
                )}

                {/* Collapsible Quick Scratchpad (balanced Left Pane on Listening & Inline-Cloze parts) */}
                {(!hasLeftPassage || passageMovedToRight) && (
                  <div
                    id="left-quick-scratchpad"
                    className="exam-surface-card overflow-hidden rounded-xl border border-slate-200 bg-slate-50/80"
                  >
                    <button
                      type="button"
                      onClick={() => setScratchpadOpen((v) => !v)}
                      className="flex w-full items-center justify-between gap-2 px-3.5 py-2.5 text-left text-xs font-extrabold text-slate-800 hover:bg-slate-100/80"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <StickyNote className="h-3.5 w-3.5 text-amber-600" />
                        Ghi chú nháp (Quick Scratchpad)
                      </span>
                      {scratchpadOpen ? (
                        <ChevronUp className="h-4 w-4 text-slate-400" />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-slate-400" />
                      )}
                    </button>
                    {scratchpadOpen && (
                      <div className="border-t border-slate-200/80 p-3 space-y-1.5">
                        <textarea
                          rows={7}
                          value={scratchpadText}
                          onChange={(e) => {
                            const next = e.target.value;
                            setScratchpadText(next);
                            if (typeof window !== 'undefined') {
                              try {
                                window.localStorage.setItem(`lexipeak_scratchpad_${slug}`, next);
                              } catch {}
                            }
                          }}
                          placeholder="Ghi nhanh từ khóa, paraphrase, loại từ cần điền (N / V / Adj) hoặc số liệu nghe được... (tự động lưu cục bộ)"
                          className="w-full rounded-lg border border-slate-300 bg-white p-2.5 text-xs leading-relaxed text-slate-800 focus:border-indigo-600 focus:outline-none"
                        />
                        <div className="flex items-center justify-between text-[10px] text-slate-500">
                          <span>Tự động lưu trên trình duyệt · Phím tắt: Alt+←/→ chuyển câu, Alt+F cắm cờ</span>
                          {scratchpadText.length > 0 && (
                            <button
                              type="button"
                              onClick={() => {
                                setScratchpadText('');
                                if (typeof window !== 'undefined') {
                                  window.localStorage.removeItem(`lexipeak_scratchpad_${slug}`);
                                }
                              }}
                              className="font-bold text-rose-600 hover:underline"
                            >
                              Xóa nháp
                            </button>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </HighlightablePane>

            {/* CRISP CENTER DRAG HANDLE (w-2.5 with ↔ pill grip, 22%..78%, double-click 50/50) */}
            <div
              id="cbt-split-drag-handle"
              role="separator"
              aria-orientation="vertical"
              aria-valuenow={Math.round(leftRatio)}
              aria-valuemin={22}
              aria-valuemax={78}
              aria-label="Kéo để thay đổi kích thước 2 bên (Nhấp đúp để về 50/50)"
              title="Kéo sang trái/phải (22%–78%) · Nhấp đúp về 50/50"
              onDoubleClick={() => updateSplitRatio(50)}
              onMouseDown={(e) => {
                e.preventDefault();
                isDraggingRef.current = true;
                setIsDragging(true);
                document.body.style.cursor = 'col-resize';
                document.body.style.userSelect = 'none';
              }}
              onTouchStart={() => {
                isDraggingRef.current = true;
                setIsDragging(true);
              }}
              className={`group relative hidden lg:flex w-2.5 shrink-0 cursor-col-resize items-center justify-center border-x select-none transition ${
                isDragging
                  ? 'border-indigo-500 bg-indigo-100'
                  : 'border-slate-200 bg-slate-100/90 hover:bg-indigo-50'
              }`}
            >
              <div
                className={`z-10 flex h-8 w-5 items-center justify-center rounded-full border shadow-xs transition ${
                  isDragging
                    ? 'border-indigo-600 bg-indigo-600 text-white scale-110'
                    : 'border-slate-300 bg-white text-slate-500 group-hover:border-indigo-500 group-hover:text-indigo-600'
                }`}
              >
                <MoveHorizontal className="h-3.5 w-3.5" />
              </div>
              {Math.round(leftRatio) !== 50 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    updateSplitRatio(50);
                  }}
                  title="Đặt lại 50/50"
                  className="pointer-events-auto absolute top-3 z-20 hidden rounded bg-slate-900 px-1.5 py-0.5 font-mono text-[9px] font-bold text-white shadow-sm group-hover:block whitespace-nowrap"
                >
                  50/50
                </button>
              )}
            </div>

            {/* RIGHT PANE: Zero-Clutter CD-IELTS Question Components */}
            <HighlightablePane
              className={`exam-pane studio-scroll h-full min-w-0 flex-1 overflow-y-auto px-5 py-4 sm:px-7 sm:py-5 ${
                mobilePane === 'right' ? 'block w-full' : 'hidden'
              } lg:block`}
            >
              <CdIeltsQuestionGroups
                groups={activeGroups}
                answers={answers}
                setAnswer={setAnswer}
                flaggedQuestions={flaggedQuestions}
                toggleFlag={toggleFlag}
                focusedQuestionId={focusedQuestionId}
                setFocusedQuestionId={setFocusedQuestionId}
                showHints={showHints}
                submitted={Boolean(submission)}
                gradedResults={gradedResults}
                writingEvaluations={submission?.writingEvaluations || []}
                modelAnswers={modelAnswers}
                retryOnlyIds={retryOnlyIds}
                isListeningPart={isListeningPart}
                getEvidenceStartSec={(qNum) => findSegmentForQuestion(activeScriptSegments, qNum)?.startSec ?? null}
                onPlayEvidence={handlePlayEvidenceForQuestion}
                onScrollToScript={handleScrollToScriptForQuestion}
                onJumpToPassageRef={handleJumpToPassageRef}
              />
            </HighlightablePane>
          </div>

          {/* 4. OFFICIAL CD-IELTS BOTTOM NAVIGATION FOOTER (h-11 / 44px) WITH HAIRLINE PROGRESS BAR */}
          <footer className="exam-chrome relative flex h-11 shrink-0 items-center justify-between gap-2 border-t border-slate-200 bg-white px-2.5 sm:px-4">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[2.5px] bg-slate-200/70"
              title={`Tiến độ hoàn thành: ${totalAnsweredCount}/${allFlatSlots.length} (${overallAnsweredPct}%)`}
            >
              <div
                id="cbt-bottom-progress-fill"
                style={{ width: `${overallAnsweredPct}%` }}
                className="h-full bg-indigo-600 transition-all duration-300"
              />
            </div>
            <div className="studio-scroll flex flex-1 items-center gap-2 overflow-x-auto py-1">
              {activeSection.parts.map((part, pIdx) => {
                const slots = partSlotsMap[part.id] || [];
                const answeredInPart = slots.filter((s) => isSlotAnswered(s)).length;
                const isActive = pIdx === activePartIdx;
                const shortLabel = `PART ${pIdx + 1}`;

                if (!isActive) {
                  return (
                    <button
                      key={part.id}
                      type="button"
                      id={`bottom-part-pill-${part.id}`}
                      onClick={() => {
                        setActivePartIdx(pIdx);
                        setMobilePane('right');
                      }}
                      className="inline-flex h-7 shrink-0 items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 text-[11px] font-bold text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/60"
                    >
                      <span>{shortLabel}</span>
                      <span className="font-mono text-[10px] text-slate-400">
                        {answeredInPart}/{slots.length}
                      </span>
                    </button>
                  );
                }

                return (
                  <div
                    key={part.id}
                    className="flex shrink-0 items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50/50 px-2 py-0.5"
                  >
                    <span className="pr-1 text-[11px] font-extrabold text-indigo-800 whitespace-nowrap">
                      {shortLabel}
                    </span>
                    <div className="flex items-center gap-1">
                      {slots.map((slot) => {
                        const answered = isSlotAnswered(slot);
                        const flagged = Boolean(flaggedQuestions[slot.questionId]);
                        const focused = focusedQuestionId === slot.questionId;
                        const res = gradedResults?.[slot.questionId];

                        let btnCls =
                          'border-slate-300 bg-white text-slate-700 hover:border-indigo-400';
                        if (res) {
                          btnCls = res.isCorrect
                            ? 'border-emerald-600 bg-emerald-600 text-white'
                            : res.isPartial
                            ? 'border-amber-500 bg-amber-500 text-white'
                            : 'border-rose-500 bg-rose-500 text-white';
                        } else if (answered) {
                          btnCls = 'border-indigo-600 bg-indigo-100 text-indigo-900 font-extrabold';
                        }

                        if (focused) {
                          btnCls += ' ring-2 ring-indigo-600 ring-offset-1';
                        }

                        return (
                          <button
                            key={`${slot.questionId}-${slot.label}`}
                            type="button"
                            id={`nav-sq-${slot.label}`}
                            onClick={() => scrollToQuestion(slot.sectionIdx, slot.partIdx, slot.questionId)}
                            className={`relative inline-flex h-6 min-w-[1.5rem] items-center justify-center rounded border px-1 font-mono text-[11px] font-bold transition ${btnCls}`}
                          >
                            {slot.label}
                            {flagged && !res && (
                              <span className="absolute -right-0.5 -top-0.5 h-2 w-2 rounded-full bg-amber-400 ring-1 ring-white" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Compact Prev / Next Arrows */}
            <div className="flex shrink-0 items-center gap-1 pl-2 border-l border-slate-200">
              <button
                type="button"
                disabled={activeSecIdx === 0 && activePartIdx === 0}
                onClick={goPrevPart}
                aria-label="Phần trước"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-35"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
              </button>
              <button
                type="button"
                disabled={
                  activeSecIdx === exam.sections.length - 1 &&
                  activePartIdx === activeSection.parts.length - 1
                }
                onClick={goNextPart}
                aria-label="Phần tiếp theo"
                className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-indigo-600 text-white hover:bg-indigo-700 disabled:opacity-35"
              >
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </footer>
        </>
      )}
      {/* Draft Restored Toast */}
      {restoredToast && (
        <div
          id="draft-restored-toast"
          role="status"
          className="fixed bottom-14 left-1/2 z-50 -translate-x-1/2 flex items-center gap-2 rounded-xl border border-emerald-200 bg-slate-900 px-4 py-2 text-xs font-bold text-white shadow-xl"
        >
          <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          <span>Đã khôi phục bài làm gần nhất</span>
          <button
            type="button"
            onClick={() => setRestoredToast(false)}
            className="ml-1 text-slate-400 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}

export function ExamWorkspaceClient({ slug }: { slug: string }) {
  return (
    <HighlightProvider examSlug={slug}>
      <ExamStudioInner slug={slug} />
    </HighlightProvider>
  );
}

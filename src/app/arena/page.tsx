'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Swords,
  Trophy,
  Flame,
  Clock,
  Volume2,
  VolumeX,
  Zap,
  CheckCircle2,
  XCircle,
  RotateCcw,
  BookmarkPlus,
  Check,
  ArrowRight,
  Sparkles,
  Keyboard,
} from 'lucide-react';
import { useSiteTheme } from '@/context/ThemeContext';
import { useAuth } from '@/context/AuthContext';
import { auth } from '@/lib/firebase-client';
import {
  ARENA_QUESTION_BANK,
  ARENA_TRACKS,
  ArenaQuestion,
  ArenaTrackId,
} from '@/lib/arena-bank';
import {
  awardStudyPoints,
  getAcademicRank,
  getDefaultRewards,
  loadStudyRewards,
  StudyRewardsState,
} from '@/lib/study-rewards';

const ARENA_DURATION_SEC = 60;
const BEST_SCORE_KEY = 'lexipeak_arena_best_score';

const CURATED_LEADERBOARD = [
  { id: 'c1', name: 'Nguyễn Minh Khôi', school: 'PTNK · TP.HCM', score: 1850, combo: 11, badge: 'Kiện Tướng C2' },
  { id: 'c2', name: 'Trần Hà Linh', school: 'HN-Ams · Hà Nội', score: 1520, combo: 9, badge: 'Kiện Tướng C2' },
  { id: 'c3', name: 'Lê Quốc Bảo', school: 'Chuyên Thoại Ngọc Hầu', score: 1190, combo: 8, badge: 'Đội Tuyển QG' },
  { id: 'c4', name: 'Phạm Gia Hân', school: 'Chuyên Lê Hồng Phong', score: 860, combo: 6, badge: 'Đội Tuyển QG' },
  { id: 'c5', name: 'Võ Hoàng Nam', school: 'IELTS Target 8.5', score: 540, combo: 5, badge: 'Học Giả C1' },
];

function shuffleQuestions(list: ArenaQuestion[]): ArenaQuestion[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function playFeedbackTone(kind: 'correct' | 'wrong', combo: number, muted: boolean) {
  if (muted || typeof window === 'undefined') return;
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    if (kind === 'correct') {
      const baseFreq = Math.min(880, 520 + combo * 35);
      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, now);
      osc.frequency.exponentialRampToValueAtTime(baseFreq * 1.25, now + 0.11);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
      osc.start(now);
      osc.stop(now + 0.17);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(210, now);
      osc.frequency.exponentialRampToValueAtTime(140, now + 0.14);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.17);
      osc.start(now);
      osc.stop(now + 0.18);
    }
    window.setTimeout(() => ctx.close().catch(() => {}), 300);
  } catch {}
}

interface MistakeRecord {
  question: ArenaQuestion;
  chosenIndex: number;
}

export default function ArenaPage() {
  const { isObsidian } = useSiteTheme();
  const { user, profile } = useAuth();

  const [selectedTrack, setSelectedTrack] = useState<ArenaTrackId>('idioms');
  const [phase, setPhase] = useState<'lobby' | 'playing' | 'summary'>('lobby');
  const [muted, setMuted] = useState(false);

  const [deck, setDeck] = useState<ArenaQuestion[]>([]);
  const [qIdx, setQIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(ARENA_DURATION_SEC);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [maxCombo, setMaxCombo] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [mistakes, setMistakes] = useState<MistakeRecord[]>([]);
  const [flashState, setFlashState] = useState<'idle' | 'correct' | 'wrong'>('idle');
  const [lastFeedback, setLastFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [savedSrsIds, setSavedSrsIds] = useState<Record<string, boolean>>({});
  const [lpAwarded, setLpAwarded] = useState(0);

  const [rewards, setRewards] = useState<StudyRewardsState>(getDefaultRewards);
  const [bestScore, setBestScore] = useState(0);
  const finishedRef = useRef(false);

  useEffect(() => {
    setRewards(loadStudyRewards());
    try {
      const savedBest = Number(window.localStorage.getItem(BEST_SCORE_KEY) || '0');
      if (Number.isFinite(savedBest)) setBestScore(savedBest);
    } catch {}
  }, []);

  const currentQuestion = deck[qIdx] || null;

  const multiplier = combo >= 9 ? 4 : combo >= 6 ? 3 : combo >= 3 ? 2 : 1;
  const comboBadge =
    combo >= 9
      ? '🔥 UNSTOPPABLE (x4)'
      : combo >= 6
      ? '⚡ x3 COMBO'
      : combo >= 3
      ? '✦ x2 COMBO'
      : null;

  const finishRound = useCallback(
    (finalScore: number, finalCorrect: number) => {
      if (finishedRef.current) return;
      finishedRef.current = true;
      setPhase('summary');

      const earnedLp = Math.max(15, Math.min(180, Math.round(finalScore / 15) + finalCorrect * 5));
      setLpAwarded(earnedLp);
      const updated = awardStudyPoints(earnedLp, 'exam_submit');
      setRewards(updated);

      if (finalScore > bestScore) {
        setBestScore(finalScore);
        try {
          window.localStorage.setItem(BEST_SCORE_KEY, String(finalScore));
        } catch {}
      }
    },
    [bestScore]
  );

  // Countdown timer tick
  useEffect(() => {
    if (phase !== 'playing') return;
    const timer = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  // Trigger finish when time hits 0
  useEffect(() => {
    if (phase === 'playing' && timeLeft === 0) {
      finishRound(score, correctCount);
    }
  }, [phase, timeLeft, score, correctCount, finishRound]);

  const startDuel = () => {
    const trackQuestions = ARENA_QUESTION_BANK.filter((q) => q.track === selectedTrack);
    const shuffled = shuffleQuestions(trackQuestions);
    finishedRef.current = false;
    setDeck(shuffled);
    setQIdx(0);
    setTimeLeft(ARENA_DURATION_SEC);
    setScore(0);
    setCombo(0);
    setMaxCombo(0);
    setCorrectCount(0);
    setAnsweredCount(0);
    setMistakes([]);
    setFlashState('idle');
    setLastFeedback(null);
    setLpAwarded(0);
    setPhase('playing');
  };

  const handleSelectOption = useCallback(
    (optIdx: number) => {
      if (phase !== 'playing' || !currentQuestion) return;
      const isCorrect = optIdx === currentQuestion.correctIndex;
      setAnsweredCount((c) => c + 1);

      if (isCorrect) {
        const nextCombo = combo + 1;
        const nextMult = nextCombo >= 9 ? 4 : nextCombo >= 6 ? 3 : nextCombo >= 3 ? 2 : 1;
        const gained = 100 * nextMult;
        setCombo(nextCombo);
        setMaxCombo((m) => Math.max(m, nextCombo));
        setCorrectCount((c) => c + 1);
        setScore((s) => s + gained);
        setFlashState('correct');
        setLastFeedback({ ok: true, text: `+${gained} điểm · ${currentQuestion.term}` });
        playFeedbackTone('correct', nextCombo, muted);
      } else {
        setCombo(0);
        setFlashState('wrong');
        setMistakes((prev) => [...prev, { question: currentQuestion, chosenIndex: optIdx }]);
        setLastFeedback({
          ok: false,
          text: `Đáp án chuẩn: ${currentQuestion.options[currentQuestion.correctIndex]}`,
        });
        playFeedbackTone('wrong', 0, muted);
      }

      window.setTimeout(() => setFlashState('idle'), 260);

      // Advance to next question (looping shuffled deck for full 60s Blitz)
      setQIdx((prev) => {
        if (prev + 1 < deck.length) return prev + 1;
        setDeck((d) => shuffleQuestions(d));
        return 0;
      });
    },
    [phase, currentQuestion, combo, muted, deck.length]
  );

  // Keyboard shortcuts 1, 2, 3, 4 during active 60s gameplay
  useEffect(() => {
    if (phase !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleSelectOption(Number(e.key) - 1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [phase, handleSelectOption]);

  const handleSaveMistakeToSrs = async (q: ArenaQuestion) => {
    const newCard = {
      cardId: `arena_${q.id}_${Date.now()}`,
      word: q.term,
      phonetic: '/c1-c2/',
      partOfSpeech: 'arena',
      level: 'C2',
      topic: 'Đấu Trường 60s',
      meaningVi: q.explanationVi,
      definitionEn: q.prompt,
      exampleEn: q.prompt.replace('______', q.options[q.correctIndex]),
      exampleVi: q.explanationVi,
      collocations: [q.term],
      synonyms: [],
      isPublic: false,
    };

    try {
      const raw = window.localStorage.getItem('lexipeak_custom_vocab');
      const existing = raw ? JSON.parse(raw) : [];
      const arr = Array.isArray(existing) ? existing : [];
      if (!arr.some((c: { word?: string }) => c.word?.toLowerCase() === q.term.toLowerCase())) {
        arr.unshift(newCard);
        window.localStorage.setItem('lexipeak_custom_vocab', JSON.stringify(arr.slice(0, 120)));
      }
    } catch {}

    if (auth.currentUser) {
      try {
        const token = await auth.currentUser.getIdToken();
        await fetch('/api/vocab/custom', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
          body: JSON.stringify({
            word: q.term,
            meaningVi: q.explanationVi,
            contextSentence: q.prompt.replace('______', q.options[q.correctIndex]),
          }),
        });
      } catch {}
    }

    setSavedSrsIds((prev) => ({ ...prev, [q.id]: true }));
  };

  const leaderboard = useMemo(() => {
    const userScore = Math.max(bestScore, score);
    const userEntry = {
      id: 'you',
      name: `${profile?.displayName || user?.displayName || 'Bạn'} (Bạn)`,
      school: getAcademicRank(rewards.points).title,
      score: userScore,
      combo: maxCombo,
      badge: 'Học viên',
      isCurrentUser: true,
    };
    const merged = [
      ...CURATED_LEADERBOARD.map((r) => ({ ...r, isCurrentUser: false })),
      ...(userScore > 0 ? [userEntry] : []),
    ];
    merged.sort((a, b) => b.score - a.score);
    return merged;
  }, [bestScore, score, profile?.displayName, user?.displayName, rewards.points, maxCombo]);

  const activeTrackObj = ARENA_TRACKS.find((t) => t.id === selectedTrack) || ARENA_TRACKS[0];
  const accuracy = answeredCount > 0 ? Math.round((correctCount / answeredCount) * 100) : 0;

  // SVG countdown ring math
  const ringSize = 84;
  const ringStroke = 6;
  const ringR = (ringSize - ringStroke) / 2;
  const ringCirc = 2 * Math.PI * ringR;
  const ringOffset = ringCirc - (timeLeft / ARENA_DURATION_SEC) * ringCirc;
  const ringColor = timeLeft <= 10 ? '#F43F5E' : timeLeft <= 20 ? '#F59E0B' : '#6366F1';

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      {/* Top Arena Banner */}
      <section
        className={`rounded-3xl border p-6 sm:p-7 transition ${
          isObsidian
            ? 'obsidian-glass text-white shadow-2xl shadow-indigo-950/50'
            : 'border-indigo-200 bg-white text-slate-900 shadow-sm'
        }`}
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-400">
              <Swords className="h-3.5 w-3.5" />
              Đấu Trường Tốc Độ 60 Giây · Academic Blitz
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Đấu Trường LexiPeak (60s Speed Duel)
            </h1>
            <p className={`text-xs sm:text-sm ${isObsidian ? 'text-slate-300' : 'text-slate-600'}`}>
              Chọn 1 trong 3 đấu trường C1–C2, bấm phím <kbd className="rounded bg-white/10 px-1.5 py-0.5 font-mono text-[11px]">1–4</kbd> để tích chuỗi Combo x2/x3/x4 và săn LexiPoints!
            </p>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              id="arena-sound-toggle"
              onClick={() => setMuted((m) => !m)}
              title={muted ? 'Bật âm thanh phản hồi' : 'Tắt âm thanh phản hồi'}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                isObsidian
                  ? 'border-white/15 bg-white/[0.06] text-slate-200 hover:bg-white/10'
                  : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              {muted ? <VolumeX className="h-4 w-4 text-rose-400" /> : <Volume2 className="h-4 w-4 text-emerald-400" />}
              {muted ? 'Đã tắt tiếng' : 'Âm thanh'}
            </button>
            <div
              className={`rounded-xl border px-3.5 py-2 text-right ${
                isObsidian ? 'border-amber-400/30 bg-amber-500/10' : 'border-amber-200 bg-amber-50'
              }`}
            >
              <div className={`text-[10px] font-bold uppercase ${isObsidian ? 'text-amber-300' : 'text-amber-700'}`}>
                Kỷ lục cá nhân
              </div>
              <div className="font-mono text-base font-extrabold text-amber-400">
                {bestScore.toLocaleString('en-US')} đ
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* PHASE 1: LOBBY — SELECT 1 OF 3 ARENAS */}
      {phase === 'lobby' && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
              {ARENA_TRACKS.map((track) => {
                const active = selectedTrack === track.id;
                const accentRing =
                  track.accent === 'amber'
                    ? 'border-amber-400 ring-2 ring-amber-400/30'
                    : track.accent === 'emerald'
                    ? 'border-emerald-400 ring-2 ring-emerald-400/30'
                    : 'border-sky-400 ring-2 ring-sky-400/30';

                return (
                  <button
                    key={track.id}
                    type="button"
                    id={`arena-track-${track.id}`}
                    onClick={() => setSelectedTrack(track.id)}
                    className={`book-card flex flex-col justify-between rounded-2xl border-2 p-5 text-left transition ${
                      active
                        ? isObsidian
                          ? `${accentRing} bg-[#131C35] text-white shadow-xl`
                          : `${accentRing} bg-indigo-50/40 text-slate-900 shadow-md`
                        : isObsidian
                        ? 'border-white/12 bg-[#0D1426]/80 text-slate-200 hover:border-white/30'
                        : 'border-slate-200 bg-white text-slate-800 hover:border-indigo-300'
                    }`}
                  >
                    <div className="space-y-2.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 font-mono text-[10px] font-extrabold ${
                          track.accent === 'amber'
                            ? 'bg-amber-500/20 text-amber-300'
                            : track.accent === 'emerald'
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : 'bg-sky-500/20 text-sky-300'
                        }`}
                      >
                        {track.badge}
                      </span>
                      <h2 className="text-sm font-extrabold leading-snug">{track.title}</h2>
                      <p className={`text-xs leading-relaxed ${isObsidian ? 'text-slate-400' : 'text-slate-600'}`}>
                        {track.description}
                      </p>
                    </div>
                    <div className="mt-4 flex items-center justify-between text-[11px] font-bold">
                      <span className="font-mono text-indigo-400">60 giây · 12+ câu</span>
                      {active && <CheckCircle2 className="h-4 w-4 text-emerald-400" />}
                    </div>
                  </button>
                );
              })}
            </div>

            <div
              className={`flex flex-col sm:flex-row items-center justify-between gap-4 rounded-2xl border p-5 ${
                isObsidian ? 'obsidian-glass text-white' : 'border-slate-200 bg-white text-slate-900 shadow-xs'
              }`}
            >
              <div className="space-y-1">
                <div className="text-xs font-bold uppercase tracking-wider text-indigo-400">
                  Đấu trường đã chọn
                </div>
                <div className="text-base font-extrabold">{activeTrackObj.title}</div>
                <div className={`flex items-center gap-3 text-xs ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
                  <span className="inline-flex items-center gap-1">
                    <Keyboard className="h-3.5 w-3.5" /> Phím tắt 1, 2, 3, 4
                  </span>
                  <span>·</span>
                  <span className="inline-flex items-center gap-1 text-amber-400 font-bold">
                    <Flame className="h-3.5 w-3.5" /> Combo x2 / x3 / x4
                  </span>
                </div>
              </div>

              <button
                type="button"
                id="arena-start-btn"
                onClick={startDuel}
                className="inline-flex w-full sm:w-auto items-center justify-center gap-2 rounded-full bg-gradient-to-r from-amber-400 via-amber-500 to-orange-500 px-7 py-3 text-sm font-extrabold text-slate-950 shadow-lg shadow-amber-500/25 transition hover:-translate-y-0.5 hover:brightness-105"
              >
                <Zap className="h-4 w-4 fill-slate-950" />
                Bắt Đầu 60s Blitz
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Right: Bảng Vinh Danh Học Giả LexiPeak */}
          <aside
            id="arena-leaderboard-card"
            className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
              isObsidian ? 'obsidian-glass text-white' : 'border-slate-200 bg-white text-slate-900 shadow-sm'
            }`}
          >
            <div className="flex items-center justify-between border-b border-white/10 pb-3">
              <div className="flex items-center gap-2 text-sm font-extrabold">
                <Trophy className="h-4 w-4 text-amber-400" />
                Bảng Vinh Danh Học Giả
              </div>
              <span className="font-mono text-[10px] font-bold text-indigo-400">TOP BLITZ</span>
            </div>

            <div className="space-y-2">
              {leaderboard.map((row, idx) => (
                <div
                  key={row.id}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                    row.isCurrentUser
                      ? 'bg-indigo-500/20 ring-1 ring-indigo-400/50 font-extrabold'
                      : isObsidian
                      ? 'bg-white/[0.03]'
                      : 'bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full font-mono text-[10px] font-extrabold ${
                        idx === 0
                          ? 'bg-amber-400 text-slate-950'
                          : idx === 1
                          ? 'bg-slate-300 text-slate-950'
                          : idx === 2
                          ? 'bg-amber-700 text-white'
                          : 'bg-white/10 text-slate-400'
                      }`}
                    >
                      #{idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-bold">{row.name}</div>
                      <div className={`truncate text-[10px] ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
                        {row.school}
                      </div>
                    </div>
                  </div>
                  <span className="font-mono font-extrabold text-amber-400">
                    {row.score.toLocaleString('en-US')}
                  </span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}

      {/* PHASE 2: ACTIVE 60-SECOND GAMEPLAY */}
      {phase === 'playing' && currentQuestion && (
        <section
          id="arena-gameplay-stage"
          className={`relative overflow-hidden rounded-3xl border-2 p-6 sm:p-8 transition-colors duration-200 ${
            flashState === 'correct'
              ? 'border-emerald-400 bg-emerald-950/40'
              : flashState === 'wrong'
              ? 'border-rose-500 bg-rose-950/40'
              : isObsidian
              ? 'border-indigo-400/35 bg-[#0D1426]/90 text-white backdrop-blur-xl'
              : 'border-indigo-200 bg-white text-slate-900 shadow-lg'
          }`}
        >
          {/* Top HUD: Countdown Ring + Score + Combo Multiplier */}
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
            <div className="flex items-center gap-4">
              {/* Countdown Ring */}
              <div className="relative flex items-center justify-center" style={{ width: ringSize, height: ringSize }}>
                <svg width={ringSize} height={ringSize} className="-rotate-90">
                  <circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={ringR}
                    fill="none"
                    stroke={isObsidian ? 'rgba(255,255,255,0.12)' : '#E2E8F0'}
                    strokeWidth={ringStroke}
                  />
                  <circle
                    cx={ringSize / 2}
                    cy={ringSize / 2}
                    r={ringR}
                    fill="none"
                    stroke={ringColor}
                    strokeWidth={ringStroke}
                    strokeLinecap="round"
                    strokeDasharray={ringCirc}
                    strokeDashoffset={ringOffset}
                    style={{ transition: 'stroke-dashoffset 0.95s linear' }}
                  />
                </svg>
                <span
                  id="arena-countdown-value"
                  className={`absolute font-mono text-xl font-extrabold tabular-nums ${
                    timeLeft <= 10 ? 'text-rose-400 animate-pulse' : ''
                  }`}
                >
                  {timeLeft}s
                </span>
              </div>

              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-indigo-400">
                  {activeTrackObj.shortTitle}
                </div>
                <div className="mt-0.5 flex items-baseline gap-2">
                  <span id="arena-live-score" className="font-mono text-3xl font-extrabold tabular-nums">
                    {score.toLocaleString('en-US')}
                  </span>
                  <span className="text-xs font-bold text-slate-400">điểm</span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <div
                id="arena-combo-pill"
                className={`inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-mono text-xs font-extrabold transition ${
                  combo >= 9
                    ? 'bg-gradient-to-r from-rose-500 to-amber-500 text-white shadow-lg shadow-amber-500/40 animate-pulse'
                    : combo >= 3
                    ? 'bg-amber-400 text-slate-950 shadow-md shadow-amber-400/30'
                    : isObsidian
                    ? 'bg-white/10 text-slate-300'
                    : 'bg-slate-100 text-slate-600'
                }`}
              >
                <Flame className="h-3.5 w-3.5" />
                {comboBadge || `Combo ${combo} (x${multiplier})`}
              </div>

              <button
                type="button"
                id="arena-finish-early-btn"
                onClick={() => finishRound(score, correctCount)}
                className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                  isObsidian
                    ? 'border-white/15 bg-white/5 text-slate-300 hover:bg-white/10'
                    : 'border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                }`}
              >
                Kết thúc
              </button>
            </div>
          </div>

          {/* Question Stem */}
          <div className="py-7 space-y-6">
            <div className="flex items-center justify-between text-xs font-bold text-slate-400">
              <span>Câu #{answeredCount + 1} · Đúng {correctCount}/{answeredCount}</span>
              {lastFeedback && (
                <span className={lastFeedback.ok ? 'text-emerald-400' : 'text-rose-400'}>
                  {lastFeedback.text}
                </span>
              )}
            </div>

            <h2
              id="arena-question-prompt"
              className="text-lg sm:text-2xl font-extrabold leading-relaxed"
            >
              {currentQuestion.prompt}
            </h2>

            {/* 4 Keyboard-Accessible Option Buttons */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {currentQuestion.options.map((opt, idx) => (
                <button
                  key={`${currentQuestion.id}-${idx}`}
                  type="button"
                  id={`arena-opt-${idx}`}
                  onClick={() => handleSelectOption(idx)}
                  className={`group flex items-center gap-3 rounded-2xl border-2 px-4 py-4 text-left text-sm font-bold transition active:scale-[0.99] ${
                    isObsidian
                      ? 'border-white/15 bg-white/[0.04] text-white hover:border-indigo-400 hover:bg-indigo-500/20'
                      : 'border-slate-200 bg-slate-50 text-slate-900 hover:border-indigo-500 hover:bg-indigo-50/70'
                  }`}
                >
                  <span
                    className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg font-mono text-xs font-extrabold ${
                      isObsidian
                        ? 'bg-white/10 text-amber-300 group-hover:bg-indigo-500 group-hover:text-white'
                        : 'bg-white text-indigo-700 ring-1 ring-slate-200 group-hover:bg-indigo-600 group-hover:text-white'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <span className="leading-snug">{opt}</span>
                </button>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* PHASE 3: POST-ROUND ARENA SUMMARY CARD + MISTAKES REVIEW + LIVE LEADERBOARD */}
      {phase === 'summary' && (
        <div id="arena-summary-card" className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
          <div className="lg:col-span-8 space-y-5">
            <section
              className={`rounded-3xl border p-6 sm:p-7 space-y-6 ${
                isObsidian ? 'obsidian-glass text-white' : 'border-indigo-200 bg-white text-slate-900 shadow-md'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 font-mono text-xs font-extrabold text-emerald-400">
                    <Sparkles className="h-3.5 w-3.5" />
                    +{lpAwarded} LP đã cộng vào hồ sơ!
                  </span>
                  <h2 className="mt-2 text-2xl font-extrabold">
                    Tổng Kết Đấu Trường · {activeTrackObj.shortTitle}
                  </h2>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    id="arena-play-again-btn"
                    onClick={startDuel}
                    className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white shadow-md hover:bg-indigo-500"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Đấu lại 60s
                  </button>
                  <button
                    type="button"
                    onClick={() => setPhase('lobby')}
                    className={`rounded-full border px-4 py-2.5 text-xs font-bold ${
                      isObsidian ? 'border-white/15 text-slate-200 hover:bg-white/10' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    Đổi đấu trường
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className={`rounded-2xl border p-4 ${isObsidian ? 'border-amber-400/30 bg-amber-500/10' : 'border-amber-200 bg-amber-50'}`}>
                  <div className="text-[11px] font-bold text-amber-400">Tổng điểm</div>
                  <div className="mt-1 font-mono text-2xl font-extrabold">{score.toLocaleString('en-US')}</div>
                </div>
                <div className={`rounded-2xl border p-4 ${isObsidian ? 'border-emerald-400/30 bg-emerald-500/10' : 'border-emerald-200 bg-emerald-50'}`}>
                  <div className="text-[11px] font-bold text-emerald-400">Độ chính xác</div>
                  <div className="mt-1 font-mono text-2xl font-extrabold">{accuracy}%</div>
                </div>
                <div className={`rounded-2xl border p-4 ${isObsidian ? 'border-indigo-400/30 bg-indigo-500/10' : 'border-indigo-200 bg-indigo-50'}`}>
                  <div className="text-[11px] font-bold text-indigo-400">Max Combo</div>
                  <div className="mt-1 font-mono text-2xl font-extrabold">🔥 {maxCombo}</div>
                </div>
                <div className={`rounded-2xl border p-4 ${isObsidian ? 'border-white/15 bg-white/[0.04]' : 'border-slate-200 bg-slate-50'}`}>
                  <div className="text-[11px] font-bold text-slate-400">Số câu đúng</div>
                  <div className="mt-1 font-mono text-2xl font-extrabold">{correctCount}/{answeredCount}</div>
                </div>
              </div>

              {/* Mistakes Review List with 1-tap + Lưu SRS */}
              <div className="space-y-3 border-t border-white/10 pt-5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-extrabold">
                    Ôn lại câu sai ({mistakes.length})
                  </h3>
                  <Link href="/vocab" className="text-xs font-bold text-indigo-400 hover:underline">
                    Mở Kho Từ Vựng SRS →
                  </Link>
                </div>

                {mistakes.length === 0 ? (
                  <div className="rounded-xl border border-emerald-400/30 bg-emerald-500/10 p-4 text-xs font-bold text-emerald-300">
                    Xuất sắc! Bạn không mắc lỗi sai nào trong lượt đấu này.
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {mistakes.map((m, idx) => {
                      const saved = Boolean(savedSrsIds[m.question.id]);
                      return (
                        <div
                          key={`${m.question.id}-${idx}`}
                          className={`rounded-2xl border p-4 space-y-2 ${
                            isObsidian ? 'border-white/12 bg-white/[0.03]' : 'border-slate-200 bg-slate-50'
                          }`}
                        >
                          <div className="flex items-start justify-between gap-3">
                            <p className="text-xs sm:text-sm font-bold leading-snug">{m.question.prompt}</p>
                            <button
                              type="button"
                              onClick={() => handleSaveMistakeToSrs(m.question)}
                              disabled={saved}
                              className={`shrink-0 inline-flex items-center gap-1 rounded-full px-3 py-1 text-[11px] font-extrabold transition ${
                                saved
                                  ? 'bg-emerald-500/20 text-emerald-400'
                                  : 'bg-indigo-600 text-white hover:bg-indigo-500'
                              }`}
                            >
                              {saved ? <Check className="h-3 w-3" /> : <BookmarkPlus className="h-3 w-3" />}
                              {saved ? 'Đã lưu SRS' : '+ Lưu SRS'}
                            </button>
                          </div>
                          <div className="flex flex-wrap items-center gap-3 text-xs">
                            <span className="inline-flex items-center gap-1 text-rose-400 font-semibold">
                              <XCircle className="h-3.5 w-3.5" />
                              Bạn chọn: {m.question.options[m.chosenIndex]}
                            </span>
                            <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                              <CheckCircle2 className="h-3.5 w-3.5" />
                              Chuẩn: {m.question.options[m.question.correctIndex]}
                            </span>
                          </div>
                          <p className={`text-xs leading-relaxed ${isObsidian ? 'text-slate-300' : 'text-slate-600'}`}>
                            {m.question.explanationVi}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>

          {/* Right Leaderboard after finishing */}
          <aside
            className={`lg:col-span-4 rounded-2xl border p-5 space-y-3 ${
              isObsidian ? 'obsidian-glass text-white' : 'border-slate-200 bg-white text-slate-900 shadow-sm'
            }`}
          >
            <div className="flex items-center gap-2 text-sm font-extrabold border-b border-white/10 pb-3">
              <Trophy className="h-4 w-4 text-amber-400" />
              Thứ Hạng Của Bạn
            </div>
            <div className="space-y-2">
              {leaderboard.map((row, idx) => (
                <div
                  key={row.id}
                  className={`flex items-center justify-between rounded-xl px-3 py-2 text-xs ${
                    row.isCurrentUser
                      ? 'bg-indigo-500/25 ring-1 ring-indigo-400 font-extrabold'
                      : isObsidian
                      ? 'bg-white/[0.03]'
                      : 'bg-slate-50'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span className="font-mono font-extrabold text-amber-400">#{idx + 1}</span>
                    <span className="truncate font-bold">{row.name}</span>
                  </div>
                  <span className="font-mono font-extrabold">{row.score.toLocaleString('en-US')}</span>
                </div>
              ))}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}

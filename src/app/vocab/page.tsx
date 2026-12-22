'use client';

import React, { useEffect, useMemo, useState } from 'react';
import {
  Volume2,
  RotateCw,
  Sparkles,
  CheckCircle2,
  Clock,
  BookOpen,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { collection, doc, onSnapshot, query, setDoc, where } from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from '@/lib/firebase-client';
import { useAuth } from '@/context/AuthContext';
import { STARTER_VOCAB_CARDS } from '@/lib/seed';
import { VocabCard, VocabProgress } from '@/types/exam';
import { FocusAmbienceControl } from '@/components/FocusAmbienceControl';
import { awardStudyPoints } from '@/lib/study-rewards';

function computeSm2(
  prev: VocabProgress | undefined,
  quality: 1 | 3 | 4 | 5
): { repetitions: number; easeFactor: number; intervalDays: number; nextReviewAt: string } {
  let repetitions = prev?.repetitions ?? 0;
  let easeFactor = prev?.easeFactor ?? 2.5;
  let intervalDays = prev?.intervalDays ?? 1;

  if (quality < 3) {
    repetitions = 0;
    intervalDays = 1;
  } else {
    if (repetitions === 0) {
      intervalDays = quality === 3 ? 2 : quality === 4 ? 4 : 7;
    } else if (repetitions === 1) {
      intervalDays = quality === 3 ? 4 : 6;
    } else {
      intervalDays = Math.max(2, Math.round(intervalDays * easeFactor));
    }
    repetitions += 1;
  }

  intervalDays = Math.min(3650, intervalDays);

  easeFactor = Math.min(
    5.0,
    Math.max(
      1.3,
      Number((easeFactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))).toFixed(2))
    )
  );

  const nextDate = new Date(Date.now() + intervalDays * 86400000).toISOString();
  return { repetitions, easeFactor, intervalDays, nextReviewAt: nextDate };
}

export default function VocabSrsPage() {
  const { user, signInWithGoogle } = useAuth();
  const [cards, setCards] = useState<VocabCard[]>(STARTER_VOCAB_CARDS);
  const [customCards, setCustomCards] = useState<VocabCard[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, VocabProgress>>({});
  const [activeIndex, setActiveIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [saving, setSaving] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [lpToast, setLpToast] = useState<{ id: number; amount: number } | null>(null);
  const [filterLevel, setFilterLevel] = useState<'ALL' | 'C1' | 'C2' | 'CUSTOM'>('ALL');

  // Load saved exam vocabulary from localStorage + Firestore API (/api/vocab/custom)
  useEffect(() => {
    let localList: VocabCard[] = [];
    try {
      const raw = window.localStorage.getItem('lexipeak_custom_vocab');
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) localList = parsed;
      }
    } catch {}
    setCustomCards(localList);

    if (!user) return;
    auth.currentUser
      ?.getIdToken()
      .then((token) =>
        fetch('/api/vocab/custom', { headers: { Authorization: `Bearer ${token}` } })
      )
      .then((r) => r.json())
      .then((data) => {
        if (Array.isArray(data.cards)) {
          const seen = new Set<string>();
          const merged: VocabCard[] = [];
          for (const c of [...data.cards, ...localList]) {
            const key = c.word.toLowerCase();
            if (!seen.has(key)) {
              seen.add(key);
              merged.push(c);
            }
          }
          setCustomCards(merged);
        }
      })
      .catch(() => {});
  }, [user]);

  useEffect(() => {
    const q = query(collection(db, 'vocab_cards'), where('isPublic', '==', true));
    const unsub = onSnapshot(
      q,
      (snap) => {
        if (!snap.empty) {
          const list = snap.docs.map((d) => d.data() as VocabCard);
          list.sort((a, b) => a.cardId.localeCompare(b.cardId));
          setCards(list);
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'vocab_cards');
        } catch {}
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) {
      setProgressMap({});
      return;
    }
    const q = query(collection(db, 'vocab_progress'), where('ownerId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const next: Record<string, VocabProgress> = {};
        snap.docs.forEach((d) => {
          const item = d.data() as VocabProgress;
          next[item.cardId] = item;
        });
        setProgressMap(next);
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'vocab_progress');
        } catch {}
      }
    );
    return () => unsub();
  }, [user]);

  const filteredCards = useMemo(() => {
    if (filterLevel === 'CUSTOM') return customCards;
    if (filterLevel === 'ALL') return cards;
    return cards.filter((c) => c.level === filterLevel);
  }, [cards, customCards, filterLevel]);

  const safeIndex = Math.min(activeIndex, Math.max(0, filteredCards.length - 1));
  const activeCard = filteredCards[safeIndex];
  const currentProgress = activeCard ? progressMap[activeCard.cardId] : undefined;

  const speakUk = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    const voices = window.speechSynthesis.getVoices();
    const ukVoice =
      voices.find((v) => v.lang === 'en-GB' && v.name.includes('Google')) ||
      voices.find((v) => v.lang === 'en-GB') ||
      voices.find((v) => v.lang.startsWith('en'));
    if (ukVoice) utter.voice = ukVoice;
    utter.lang = 'en-GB';
    utter.rate = 0.94;
    setSpeaking(true);
    utter.onend = () => setSpeaking(false);
    utter.onerror = () => setSpeaking(false);
    window.speechSynthesis.speak(utter);
    window.setTimeout(() => setSpeaking(false), 3200);
  };

  const triggerLpToast = (amount: number) => {
    const id = Date.now();
    setLpToast({ id, amount });
    window.setTimeout(() => {
      setLpToast((cur) => (cur?.id === id ? null : cur));
    }, 1800);
  };

  const handleGradeCard = async (quality: 1 | 3 | 4 | 5) => {
    if (!activeCard) return;
    setSaving(true);
    try {
      // Award +15 LP immediately for instant tactile delight
      awardStudyPoints(15, 'vocab_review');
      triggerLpToast(15);

      const sm2 = computeSm2(currentProgress, quality);
      const currentUser = auth.currentUser;
      if (currentUser) {
        const progressId = `${currentUser.uid}_${activeCard.cardId}`;
        const record: VocabProgress = {
          progressId,
          ownerId: currentUser.uid,
          cardId: activeCard.cardId,
          repetitions: sm2.repetitions,
          easeFactor: sm2.easeFactor,
          intervalDays: sm2.intervalDays,
          nextReviewAt: sm2.nextReviewAt,
          lastQuality: quality,
          updatedAt: new Date().toISOString(),
        };
        await setDoc(doc(db, 'vocab_progress', progressId), record);
      } else {
        setProgressMap((prev) => ({
          ...prev,
          [activeCard.cardId]: {
            progressId: `guest_${activeCard.cardId}`,
            ownerId: 'guest',
            cardId: activeCard.cardId,
            repetitions: sm2.repetitions,
            easeFactor: sm2.easeFactor,
            intervalDays: sm2.intervalDays,
            nextReviewAt: sm2.nextReviewAt,
            lastQuality: quality,
            updatedAt: new Date().toISOString(),
          },
        }));
      }

      setFlipped(false);
      window.setTimeout(() => {
        setActiveIndex((idx) => (idx + 1) % Math.max(1, filteredCards.length));
      }, 220);
    } catch (err) {
      try {
        handleFirestoreError(err, OperationType.WRITE, 'vocab_progress');
      } catch {}
    } finally {
      setSaving(false);
    }
  };

  const dueCount = useMemo(() => {
    const now = Date.now();
    return cards.filter((c) => {
      const p = progressMap[c.cardId];
      if (!p) return true;
      return new Date(p.nextReviewAt).getTime() <= now;
    }).length;
  }, [cards, progressMap]);

  const masteredCount = useMemo(
    () => Object.values(progressMap).filter((p) => p.repetitions >= 1).length,
    [progressMap]
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700">
            <Sparkles className="h-3.5 w-3.5" />
            Thuật toán lặp lại ngắt quãng SM-2 · Phát âm UK (en-GB)
          </div>
          <h1 className="mt-2 text-2xl font-extrabold text-slate-900">
            Kho Từ Vựng Học Thuật SRS C1–C2
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Tinh tuyển từ Đề Chọn ĐTQG An Giang 2026–2027 Vòng 2, NEC và IELTS Academic Band 8.5+.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <FocusAmbienceControl />
          {(['ALL', 'C1', 'C2', 'CUSTOM'] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              id={`vocab-filter-${lvl}`}
              onClick={() => {
                setFilterLevel(lvl);
                setActiveIndex(0);
                setFlipped(false);
              }}
              className={`rounded-xl px-3.5 py-2 text-xs font-bold transition ${
                filterLevel === lvl
                  ? lvl === 'CUSTOM'
                    ? 'bg-emerald-600 text-white'
                    : 'bg-indigo-600 text-white'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              {lvl === 'ALL'
                ? `Tất cả (${cards.length})`
                : lvl === 'CUSTOM'
                ? `Từ đã lưu từ đề thi (${customCards.length})`
                : `Chuẩn ${lvl}`}
            </button>
          ))}
        </div>
      </div>

      {/* SRS Stats Row */}
      <div className="grid grid-cols-3 gap-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <BookOpen className="h-4 w-4 text-indigo-600" />
            Tổng thẻ C1–C2
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-slate-900">{cards.length}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <Clock className="h-4 w-4 text-amber-600" />
            Cần ôn hôm nay
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-amber-700">{dueCount}</div>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-500">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            Đã ghi nhớ
          </div>
          <div className="mt-1 font-mono text-2xl font-extrabold text-emerald-700">
            {masteredCount}
          </div>
        </div>
      </div>

      {/* Active 3D Physical Flashcard */}
      {activeCard && (
        <div className="relative space-y-4">
          {/* Celebratory +15 LP floating micro-toast */}
          {lpToast && (
            <div
              key={lpToast.id}
              id="vocab-lp-toast"
              className="pointer-events-none absolute -top-3 right-6 z-20 inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-lg ring-4 ring-indigo-100 animate-bounce"
            >
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              +{lpToast.amount} LP · Tuyệt vời!
            </div>
          )}

          <div className="flashcard-scene">
            <div
              id="vocab-3d-card-inner"
              className={`flashcard-inner grid grid-cols-1 ${flipped ? 'is-flipped' : ''}`}
            >
              {/* FRONT FACE */}
              <div className="flashcard-face [grid-area:1/1] flex flex-col justify-between rounded-2xl border-2 border-slate-200/90 bg-white p-6 sm:p-8 shadow-md">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="rounded-md bg-slate-100 px-2.5 py-1 font-semibold text-slate-700">
                    {activeCard.topic}
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-bold text-indigo-700">
                      CEFR {activeCard.level}
                    </span>
                    <span className="font-mono font-semibold">
                      {safeIndex + 1} / {filteredCards.length}
                    </span>
                  </div>
                </div>

                <div className="my-10 flex flex-col items-center text-center">
                  <div className="flex items-center gap-3.5">
                    <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900">
                      {activeCard.word}
                    </h2>
                    <button
                      type="button"
                      id="vocab-speak-uk-btn"
                      onClick={() => speakUk(activeCard.word)}
                      title="Nghe phát âm Anh-Anh (UK)"
                      className={`relative inline-flex h-11 w-11 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 transition hover:bg-indigo-100 ${
                        speaking ? 'soundwave-ring bg-indigo-600 text-white' : ''
                      }`}
                    >
                      <Volume2 className="h-5 w-5" />
                    </button>
                  </div>
                  <div className="mt-2 flex items-center gap-2 text-sm text-slate-500">
                    <span className="font-mono">{activeCard.phonetic}</span>
                    <span>·</span>
                    <span className="italic">{activeCard.partOfSpeech}</span>
                  </div>

                  {currentProgress && (
                    <div className="mt-3 rounded-full bg-emerald-50 px-3 py-0.5 text-[11px] font-semibold text-emerald-700">
                      Chu kỳ SM-2 hiện tại: {currentProgress.intervalDays} ngày · EF {currentProgress.easeFactor}
                    </div>
                  )}
                </div>

                <div className="flex flex-col items-center">
                  <button
                    type="button"
                    id="vocab-flip-btn"
                    onClick={() => setFlipped(true)}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-3 text-sm font-bold text-white shadow-sm transition hover:bg-indigo-700"
                  >
                    <RotateCw className="h-4 w-4" />
                    Lật thẻ 3D xem nghĩa, ví dụ &amp; Collocations
                  </button>
                </div>
              </div>

              {/* BACK FACE (rotated 180deg) */}
              <div className="flashcard-face flashcard-back [grid-area:1/1] flex flex-col justify-between rounded-2xl border-2 border-indigo-200 bg-white p-6 sm:p-8 shadow-md space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2.5">
                    <h3 className="text-xl font-extrabold text-slate-900">{activeCard.word}</h3>
                    <span className="font-mono text-xs text-slate-500">{activeCard.phonetic}</span>
                    <button
                      type="button"
                      onClick={() => speakUk(activeCard.word)}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 hover:bg-indigo-100 ${
                        speaking ? 'soundwave-ring' : ''
                      }`}
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <button
                    type="button"
                    id="vocab-unflip-btn"
                    onClick={() => setFlipped(false)}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-slate-600 hover:bg-slate-50"
                  >
                    <RotateCw className="h-3 w-3" />
                    Mặt trước
                  </button>
                </div>

                <div className="space-y-3.5">
                  <div className="rounded-xl bg-indigo-50/70 p-4">
                    <div className="text-xs font-bold uppercase tracking-wider text-indigo-600">
                      Nghĩa Tiếng Việt &amp; Định nghĩa học thuật
                    </div>
                    <div className="mt-1 text-base font-bold text-slate-900">
                      {activeCard.meaningVi}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">{activeCard.definitionEn}</p>
                  </div>

                  <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        Ngữ cảnh chuẩn đề thi
                      </span>
                      <button
                        type="button"
                        onClick={() => speakUk(activeCard.exampleEn)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:underline"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        Nghe câu ví dụ
                      </button>
                    </div>
                    <p className="mt-1.5 text-sm font-medium text-slate-900">“{activeCard.exampleEn}”</p>
                    <p className="mt-1 text-xs text-slate-600">→ {activeCard.exampleVi}</p>
                  </div>

                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div className="rounded-xl border border-slate-200 p-3.5">
                      <div className="text-xs font-bold text-slate-700">Collocations ăn điểm</div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {activeCard.collocations.map((col) => (
                          <span
                            key={col}
                            className="rounded-md bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-800"
                          >
                            {col}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="rounded-xl border border-slate-200 p-3.5">
                      <div className="text-xs font-bold text-slate-700">Từ đồng nghĩa (Synonyms)</div>
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        {activeCard.synonyms.map((syn) => (
                          <span
                            key={syn}
                            className="rounded-md bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-800"
                          >
                            {syn}
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                {/* SM-2 Rating Buttons */}
                <div className="pt-2">
                  <div className="mb-2 flex items-center justify-center gap-2 text-xs font-semibold text-slate-500">
                    <span>
                      {user
                        ? 'Đánh giá mức độ nhớ để thuật toán SM-2 lên lịch ôn (+15 LP):'
                        : 'Đánh giá mức độ nhớ để nhận +15 LP (đăng nhập Google để đồng bộ đám mây):'}
                    </span>
                    {!user && (
                      <button
                        type="button"
                        onClick={() => signInWithGoogle()}
                        className="font-bold text-indigo-600 hover:underline"
                      >
                        Đồng bộ ngay
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleGradeCard(1)}
                      className="rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-bold text-rose-800 transition hover:bg-rose-100"
                    >
                      Quên · 1 ngày
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleGradeCard(3)}
                      className="rounded-xl border border-amber-200 bg-amber-50 py-2.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100"
                    >
                      Khó · 2 ngày
                    </button>
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => handleGradeCard(4)}
                      className="rounded-xl border border-indigo-200 bg-indigo-50 py-2.5 text-xs font-bold text-indigo-800 transition hover:bg-indigo-100"
                    >
                      Tốt · 4+ ngày
                    </button>
                    <button
                      type="button"
                      id="vocab-rate-easy-btn"
                      disabled={saving}
                      onClick={() => handleGradeCard(5)}
                      className="rounded-xl border border-emerald-200 bg-emerald-50 py-2.5 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
                    >
                      Rất dễ · 7+ ngày
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Prev / Next Navigation */}
          <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-4 py-2.5">
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setActiveIndex((i) => (i - 1 + filteredCards.length) % filteredCards.length);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
              Thẻ trước
            </button>
            <span className="font-mono text-xs font-bold text-slate-500">
              Thẻ {safeIndex + 1} / {filteredCards.length}
            </span>
            <button
              type="button"
              onClick={() => {
                setFlipped(false);
                setActiveIndex((i) => (i + 1) % filteredCards.length);
              }}
              className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-100"
            >
              Thẻ tiếp theo
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Deck Overview Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3">
        {filteredCards.map((card, idx) => {
          const prog = progressMap[card.cardId];
          const active = idx === safeIndex;
          return (
            <button
              key={card.cardId}
              type="button"
              onClick={() => {
                setActiveIndex(idx);
                setFlipped(false);
              }}
              className={`rounded-xl border p-3.5 text-left transition ${
                active
                  ? 'border-indigo-600 bg-indigo-50/50 ring-1 ring-indigo-600'
                  : 'border-slate-200 bg-white hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-slate-900">{card.word}</span>
                <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-700">
                  {card.level}
                </span>
              </div>
              <p className="mt-1 line-clamp-1 text-xs text-slate-600">{card.meaningVi}</p>
              {prog && (
                <div className="mt-1.5 text-[10px] font-semibold text-emerald-700">
                  Đã ôn {prog.repetitions} lần · Hẹn {prog.intervalDays} ngày
                </div>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}

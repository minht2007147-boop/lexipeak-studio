'use client';

import React, { useState } from 'react';
import { Play, Repeat, Volume2, Languages } from 'lucide-react';
import { formatMmSs, ScriptSegment } from '@/lib/script-segments';
import { HighlightableText } from './HighlightableText';

type ScriptViewMode = 'bilingual' | 'en' | 'vi';

export function InteractiveListeningScript({
  partId,
  segments,
  currentAudioSec,
  isAudioPlaying,
  loopSegmentId,
  hasRealAudio,
  onPlaySegment,
  onToggleLoopSegment,
  onJumpToQuestionNumber,
}: {
  partId: string;
  segments: ScriptSegment[];
  currentAudioSec: number;
  isAudioPlaying: boolean;
  loopSegmentId: string | null;
  hasRealAudio: boolean;
  onPlaySegment: (seg: ScriptSegment) => void;
  onToggleLoopSegment: (seg: ScriptSegment) => void;
  onJumpToQuestionNumber?: (qNum: number) => void;
}) {
  const [viewMode, setViewMode] = useState<ScriptViewMode>('bilingual');

  const speakFallback = (text: string) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const cleaned = text.replace(/\[Q\d+(?:[–-]\d+)?\]/gi, '');
    const utter = new SpeechSynthesisUtterance(cleaned);
    const voices = window.speechSynthesis.getVoices();
    const uk =
      voices.find((v) => v.lang === 'en-GB' && v.name.includes('Google')) ||
      voices.find((v) => v.lang === 'en-GB') ||
      voices.find((v) => v.lang.startsWith('en'));
    if (uk) utter.voice = uk;
    utter.lang = 'en-GB';
    utter.rate = 0.96;
    window.speechSynthesis.speak(utter);
  };

  const handlePlay = (seg: ScriptSegment) => {
    if (hasRealAudio) {
      onPlaySegment(seg);
    } else {
      speakFallback(seg.textEn);
    }
  };

  if (segments.length === 0) return null;

  return (
    <div
      id={`interactive-script-${partId}`}
      className="rounded-2xl border-2 border-indigo-200 bg-indigo-50/35 p-4 space-y-3"
    >
      {/* Header + 3 Clean View Modes */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-indigo-200/70 pb-2.5">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-800">
          <Languages className="h-4 w-4 text-indigo-600" />
          Script Song Ngữ Bấm-Là-Nghe
        </div>
        <div className="inline-flex rounded-lg border border-indigo-200 bg-white p-0.5 text-[11px] font-bold">
          {(
            [
              { id: 'bilingual', label: 'Song ngữ Anh – Việt' },
              { id: 'en', label: 'Chỉ English' },
              { id: 'vi', label: 'Chỉ Tiếng Việt' },
            ] as const
          ).map((m) => (
            <button
              key={m.id}
              type="button"
              onClick={() => setViewMode(m.id)}
              className={`rounded-md px-2 py-1 transition ${
                viewMode === m.id
                  ? 'bg-indigo-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Clickable Timestamped Segments */}
      <div className="space-y-2.5">
        {segments.map((seg) => {
          const isActive =
            isAudioPlaying &&
            currentAudioSec >= seg.startSec &&
            currentAudioSec < seg.endSec;
          const isLooped = loopSegmentId === seg.id;

          return (
            <div
              key={seg.id}
              id={`script-seg-${seg.id}`}
              className={`rounded-xl border p-3.5 transition ${
                isActive
                  ? 'border-indigo-500 bg-indigo-50/90 ring-2 ring-indigo-500/20 shadow-xs'
                  : 'border-slate-200/90 bg-white hover:border-indigo-300'
              }`}
            >
              {/* Segment Top Gutter: Play + Speaker + Evidence Question Badges + Loop */}
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    id={`play-seg-${seg.id}`}
                    onClick={() => handlePlay(seg)}
                    title={`Phát Audio từ ${formatMmSs(seg.startSec)}`}
                    className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[11px] font-extrabold transition ${
                      isActive
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'bg-indigo-100 text-indigo-800 hover:bg-indigo-600 hover:text-white'
                    }`}
                  >
                    <Play className="h-3 w-3 fill-current" />
                    {formatMmSs(seg.startSec)}
                  </button>

                  {seg.speaker && (
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 text-[11px] font-extrabold text-slate-800">
                      {seg.speaker}
                    </span>
                  )}

                  {isActive && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-extrabold text-emerald-800 animate-pulse">
                      <Volume2 className="h-3 w-3" />
                      Đang phát
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  {seg.questionRefs.map((qNum) => (
                    <button
                      key={qNum}
                      type="button"
                      onClick={() => onJumpToQuestionNumber?.(qNum)}
                      className="rounded-full bg-amber-100 px-2 py-0.5 font-mono text-[10px] font-extrabold text-amber-900 hover:bg-amber-200"
                    >
                      Câu {qNum}
                    </button>
                  ))}

                  {hasRealAudio && (
                    <button
                      type="button"
                      onClick={() => onToggleLoopSegment(seg)}
                      title="Lặp lại đoạn này liên tục để nghe rõ"
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[10px] font-bold transition ${
                        isLooped
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      <Repeat className="h-3 w-3" />
                      {isLooped ? 'Đang lặp' : 'Loop'}
                    </button>
                  )}
                </div>
              </div>

              {/* English Text (Highlightable + + Lưu SRS) */}
              {(viewMode === 'bilingual' || viewMode === 'en') && (
                <div className="text-[14px] leading-[1.7] text-slate-900">
                  <HighlightableText
                    blockId={`script-en-${seg.id}`}
                    text={seg.textEn}
                    as="p"
                    className="font-medium"
                  />
                </div>
              )}

              {/* Vietnamese Translation Sub-box */}
              {(viewMode === 'bilingual' || viewMode === 'vi') && (
                <p
                  className={`${
                    viewMode === 'bilingual'
                      ? 'mt-2 rounded-lg bg-slate-50/90 px-3 py-2 border border-slate-200/70'
                      : ''
                  } text-[13.5px] leading-relaxed text-slate-600`}
                >
                  {seg.textVi}
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

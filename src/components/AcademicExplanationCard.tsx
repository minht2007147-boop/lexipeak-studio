'use client';

import React from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  MinusCircle,
  Play,
  FileText,
  ArrowUpRight,
  Quote,
} from 'lucide-react';
import { parseStructuredExplanation } from '@/lib/explanation-parser';
import { formatMmSs } from '@/lib/script-segments';
import { GradedQuestionResult } from '@/types/exam';

function formatBriefUserAnswer(val: unknown): string {
  if (val === undefined || val === null) return 'Bỏ qua';
  if (typeof val === 'string') return val.trim() || 'Bỏ qua';
  if (Array.isArray(val)) return val.length > 0 ? val.join(', ') : 'Bỏ qua';
  if (typeof val === 'object') {
    const o = val as { line?: string; mistake?: string; correction?: string };
    if (!o.line && !o.mistake && !o.correction) return 'Bỏ qua';
    return `L${o.line || '?'}: ${o.mistake || '?'} → ${o.correction || '?'}`;
  }
  return String(val);
}

export function AcademicExplanationCard({
  res,
  questionNumber,
  isListeningPart = false,
  evidenceStartSec,
  onPlayEvidence,
  onScrollToScript,
  onJumpToPassageRef,
}: {
  res: GradedQuestionResult;
  questionNumber: number;
  isListeningPart?: boolean;
  evidenceStartSec?: number | null;
  onPlayEvidence?: (qNum: number) => void;
  onScrollToScript?: (qNum: number) => void;
  onJumpToPassageRef?: (ref: { paragraphIndex: number | null; lineNumber: number | null; label: string | null }) => void;
}) {
  const parsed = parseStructuredExplanation(res.explanationVi);
  const userAns = formatBriefUserAnswer(res.userAnswer);
  const isSkipped = userAns === 'Bỏ qua';

  return (
    <div className="mt-3 overflow-hidden rounded-xl border border-slate-200/90 bg-white shadow-2xs">
      {/* 1. Comparison Header Strip */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 bg-slate-50/90 px-3.5 py-2 text-xs">
        <div className="flex flex-wrap items-center gap-2">
          {res.isCorrect ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 font-extrabold text-emerald-800">
              <CheckCircle2 className="h-3.5 w-3.5" /> Chính xác
            </span>
          ) : res.isPartial ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-extrabold text-amber-900">
              <AlertTriangle className="h-3.5 w-3.5" /> Đúng một phần
            </span>
          ) : isSkipped ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-extrabold text-amber-900">
              <MinusCircle className="h-3.5 w-3.5" /> Bỏ qua
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-100 px-2.5 py-0.5 font-extrabold text-rose-800">
              <XCircle className="h-3.5 w-3.5" /> Sai
            </span>
          )}

          <span className="text-slate-600">
            Bạn chọn:{' '}
            <strong
              className={`font-mono ${
                res.isCorrect ? 'text-emerald-700' : isSkipped ? 'text-amber-700' : 'text-rose-700'
              }`}
            >
              {userAns}
            </strong>
          </span>
          <span className="text-slate-300">→</span>
          <span className="text-slate-600">
            Đáp án chuẩn:{' '}
            <strong className="rounded bg-indigo-50 px-1.5 py-0.5 font-mono font-extrabold text-indigo-800">
              {res.correctDisplay}
            </strong>
          </span>
        </div>

        <span className="font-mono text-[11px] font-extrabold text-slate-600">
          +{res.earnedPoints}/{res.maxPoints}đ
        </span>
      </div>

      {/* 2. Body: Verbatim Evidence Quote + Vietnamese Breakdown + Action Chips */}
      <div className="p-3.5 space-y-2.5">
        {parsed.evidenceQuote && (
          <div className="rounded-lg border-l-3 border-indigo-500 bg-indigo-50/55 px-3 py-2 text-[13px] leading-relaxed text-indigo-950">
            <div className="mb-0.5 flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider text-indigo-700">
              <Quote className="h-3 w-3" />
              Trích dẫn dẫn chứng
            </div>
            <p className="italic font-medium">“{parsed.evidenceQuote}”</p>
          </div>
        )}

        {parsed.bodyText && (
          <div className="space-y-0.5">
            <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
              Giải thích chi tiết &amp; Phân tích bẫy
            </div>
            <p className="text-[14px] leading-relaxed text-slate-700">{parsed.bodyText}</p>
          </div>
        )}

        {/* 3. Instant Sync Action Chips */}
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {isListeningPart && onPlayEvidence && (
            <button
              type="button"
              onClick={() => onPlayEvidence(questionNumber)}
              className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-3 py-1 text-[11px] font-extrabold text-white shadow-2xs transition hover:bg-indigo-700"
            >
              <Play className="h-3 w-3 fill-current" />
              Nghe đoạn dẫn chứng
              {evidenceStartSec !== null && evidenceStartSec !== undefined
                ? ` (${formatMmSs(evidenceStartSec)})`
                : ''}
            </button>
          )}
          {isListeningPart && onScrollToScript && (
            <button
              type="button"
              onClick={() => onScrollToScript(questionNumber)}
              className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-indigo-50 px-3 py-1 text-[11px] font-bold text-indigo-800 hover:bg-indigo-100"
            >
              <FileText className="h-3 w-3" />
              Xem Script Song Ngữ
            </button>
          )}
          {!isListeningPart &&
            onJumpToPassageRef &&
            (parsed.paragraphIndex !== null || parsed.lineNumber !== null) && (
              <button
                type="button"
                onClick={() =>
                  onJumpToPassageRef({
                    paragraphIndex: parsed.paragraphIndex,
                    lineNumber: parsed.lineNumber,
                    label: parsed.paragraphRefLabel,
                  })
                }
                className="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-extrabold text-emerald-800 hover:bg-emerald-100"
              >
                Xem đoạn {parsed.paragraphRefLabel}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </button>
            )}
        </div>
      </div>
    </div>
  );
}

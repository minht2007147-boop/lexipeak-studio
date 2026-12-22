'use client';

import React, { useState } from 'react';
import {
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Flag,
  GripHorizontal,
  X,
  Check,
  ChevronsUpDown,
} from 'lucide-react';
import { countWords } from '@/lib/grading';
import {
  ChipMatchingGroup,
  ErrorCorrectionTableGroup,
  HeadingMatchingGroup,
  InlineClozeGroup,
  QuestionGroup,
  RadioMatrixGroup,
  StandardQuestionGroup,
} from '@/lib/question-groups';
import { ExamQuestion, GradedQuestionResult, WritingEvaluation } from '@/types/exam';
import { HighlightableText } from './HighlightableText';
import { AcademicExplanationCard } from './AcademicExplanationCard';

interface SharedRenderProps {
  answers: Record<string, unknown>;
  setAnswer: (questionId: string, value: unknown) => void;
  flaggedQuestions: Record<string, boolean>;
  toggleFlag: (questionId: string) => void;
  focusedQuestionId: string | null;
  setFocusedQuestionId: (id: string) => void;
  showHints: boolean;
  submitted: boolean;
  gradedResults: Record<string, GradedQuestionResult> | null;
  writingEvaluations: WritingEvaluation[];
  modelAnswers: Record<string, string | undefined>;
  retryOnlyIds?: Set<string> | null;
  isListeningPart?: boolean;
  getEvidenceStartSec?: (qNum: number) => number | null;
  onPlayEvidence?: (qNum: number) => void;
  onScrollToScript?: (qNum: number) => void;
  onJumpToPassageRef?: (ref: { paragraphIndex: number | null; lineNumber: number | null; label: string | null }) => void;
}

function ResultBadge({ res }: { res: GradedQuestionResult }) {
  if (res.isCorrect) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" /> +{res.earnedPoints}đ
      </span>
    );
  }
  if (res.isPartial) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-bold text-amber-800 ring-1 ring-amber-200">
        <AlertTriangle className="h-3.5 w-3.5" /> +{res.earnedPoints}/{res.maxPoints}đ
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200">
      <XCircle className="h-3.5 w-3.5" /> 0/{res.maxPoints}đ
    </span>
  );
}

/* ---------- 0. MATCHING HEADINGS (i-ix) WITH SHARED LIST + ROMAN TABLE ---------- */
function HeadingMatchingView({
  group,
  props,
}: {
  group: HeadingMatchingGroup;
  props: SharedRenderProps;
}) {
  const {
    answers,
    setAnswer,
    flaggedQuestions,
    toggleFlag,
    focusedQuestionId,
    setFocusedQuestionId,
    showHints,
    submitted,
    gradedResults,
  } = props;

  const exampleHeadingLabels = new Set(
    (group.headingExamples || []).map((e) => e.headingLabel.toLowerCase())
  );
  const chosenHeadingLabels = new Set<string>();
  group.questions.forEach((q) => {
    const v = answers[q.id];
    if (typeof v === 'string' && v.trim()) {
      chosenHeadingLabels.add(v.trim().toLowerCase());
    }
  });

  return (
    <div className="space-y-3.5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
          {group.title}
        </h3>
        <span className="text-[11px] font-semibold text-slate-500">
          Chọn tiêu đề (i–ix) phù hợp cho từng đoạn
        </span>
      </div>

      {/* Shared List of Headings Box */}
      <div
        id="list-of-headings-box"
        className="exam-surface-card rounded-xl border border-indigo-200/90 bg-indigo-50/35 p-3.5 space-y-2"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-800">
            List of Headings
          </div>
          {group.headingExamples && group.headingExamples.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
              {group.headingExamples.map((ex) => (
                <span
                  key={`${ex.sectionLabel}-${ex.headingLabel}`}
                  className="rounded-md bg-slate-800 px-2 py-0.5 font-mono font-bold text-white"
                >
                  Example: {ex.sectionLabel} = {ex.headingLabel}
                </span>
              ))}
            </div>
          )}
        </div>

        <ul className="space-y-1 text-[0.9em] leading-snug">
          {group.listOfHeadings.map((h) => {
            const lower = h.label.toLowerCase();
            const isExample = exampleHeadingLabels.has(lower);
            const isChosen = chosenHeadingLabels.has(lower);
            return (
              <li
                key={h.label}
                className={`flex items-baseline gap-2 rounded-md px-2 py-1 transition ${
                  isExample
                    ? 'bg-slate-200/60 text-slate-500 line-through'
                    : isChosen
                    ? 'bg-emerald-50/80 text-slate-500 line-through'
                    : 'text-slate-800'
                }`}
              >
                <span className="w-7 shrink-0 font-mono text-xs font-extrabold text-indigo-700 no-underline inline-block">
                  {h.label}.
                </span>
                <HighlightableText
                  blockId={`heading-opt-${group.id}-${h.label}`}
                  text={h.text}
                  as="span"
                />
                {isExample && (
                  <span className="ml-auto shrink-0 rounded bg-slate-300/80 px-1.5 py-0.5 text-[10px] font-bold text-slate-700 no-underline">
                    Ví dụ
                  </span>
                )}
                {!isExample && isChosen && (
                  <span className="ml-auto shrink-0 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-800 no-underline">
                    Đã chọn
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </div>

      {/* Compact Inline Selectable Roman-Numeral Table */}
      <div className="overflow-x-auto rounded-xl border border-slate-300 shadow-2xs">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10">
            <tr className="bg-indigo-600 text-white">
              <th className="w-36 px-3 py-2 text-xs font-extrabold uppercase tracking-wider">
                Section
              </th>
              <th className="border-l border-indigo-500/70 px-3 py-2 text-xs font-extrabold uppercase tracking-wider">
                Chọn Roman Numeral ({group.romanOptions.join(', ')})
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {group.questions.map((q) => {
              const selectedVal = typeof answers[q.id] === 'string' ? (answers[q.id] as string) : '';
              const res = gradedResults?.[q.id];
              const flagged = flaggedQuestions[q.id];
              const isFocused = focusedQuestionId === q.id;

              return (
                <React.Fragment key={q.id}>
                  <tr
                    id={`question-anchor-${q.id}`}
                    data-question-id={q.id}
                    onClick={() => setFocusedQuestionId(q.id)}
                    className={`transition even:bg-slate-50/50 hover:bg-indigo-50/35 ${
                      res
                        ? res.isCorrect
                          ? 'bg-emerald-50/40'
                          : 'bg-rose-50/35'
                        : isFocused
                        ? 'bg-indigo-50/50'
                        : ''
                    }`}
                  >
                    <td className="px-3 py-2.5 text-xs font-bold">
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-5 min-w-[1.5rem] items-center justify-center rounded bg-slate-900 px-1 font-mono text-[11px] font-extrabold text-white">
                            {q.number}
                          </span>
                          <span>{q.prompt}</span>
                        </div>
                        <button
                          type="button"
                          data-hl-ignore="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFlag(q.id);
                          }}
                          className={`rounded p-1 ${
                            flagged ? 'bg-amber-100 text-amber-700' : 'text-slate-300 hover:text-slate-600'
                          }`}
                        >
                          <Flag className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="border-l border-slate-200 px-3 py-2">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {group.romanOptions.map((rom) => {
                          const isSelected = selectedVal === rom;
                          const usedElsewhere =
                            !isSelected &&
                            chosenHeadingLabels.has(rom.toLowerCase());
                          const isOfficial = Boolean(
                            res && res.correctDisplay.toLowerCase() === rom.toLowerCase()
                          );

                          let cls = isSelected
                            ? 'border-indigo-600 bg-indigo-600 text-white shadow-2xs'
                            : usedElsewhere
                            ? 'border-slate-200 bg-slate-100 text-slate-400 line-through hover:border-indigo-300'
                            : 'border-slate-300 bg-white text-slate-800 hover:border-indigo-500 hover:bg-indigo-50';

                          if (res) {
                            if (isOfficial) {
                              cls = 'border-emerald-600 bg-emerald-600 text-white';
                            } else if (isSelected && !res.isCorrect) {
                              cls = 'border-rose-600 bg-rose-600 text-white';
                            }
                          }

                          return (
                            <button
                              key={rom}
                              type="button"
                              id={`heading-btn-${q.number}-${rom}`}
                              disabled={submitted}
                              onClick={(e) => {
                                e.stopPropagation();
                                setFocusedQuestionId(q.id);
                                setAnswer(q.id, isSelected ? '' : rom);
                              }}
                              className={`min-w-[2.1rem] rounded-md border px-2 py-1 font-mono text-xs font-extrabold transition ${cls}`}
                            >
                              {rom}
                            </button>
                          );
                        })}
                      </div>
                    </td>
                  </tr>
                  {((showHints && !submitted && q.hintVi) || res) && (
                    <tr className="bg-slate-50/80">
                      <td colSpan={2} className="px-3.5 py-2 text-xs">
                        {res ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <ResultBadge res={res} />
                            <span className="font-mono font-bold text-indigo-800">
                              Đáp án: {res.correctDisplay}
                            </span>
                            {res.explanationVi && (
                              <span className="text-slate-600">— {res.explanationVi}</span>
                            )}
                          </div>
                        ) : (
                          <span className="text-amber-800">
                            <strong>Gợi ý:</strong> {q.hintVi}
                          </span>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- 1. INLINE FILL-IN-THE-BLANK CLOZE / SUMMARY ---------- */
function InlineClozeView({ group, props }: { group: InlineClozeGroup; props: SharedRenderProps }) {
  const { answers, setAnswer, focusedQuestionId, setFocusedQuestionId, submitted, gradedResults, showHints, retryOnlyIds } = props;

  const advanceToNextBlank = (currentNum: number) => {
    const ordered = group.questions.map((q) => q.number);
    const idx = ordered.indexOf(currentNum);
    if (idx === -1) return;
    for (let step = 1; step < ordered.length; step++) {
      const nextNum = ordered[(idx + step) % ordered.length];
      const nextEl = document.getElementById(`cloze-input-${nextNum}`) as HTMLInputElement | null;
      if (nextEl && !nextEl.disabled) {
        nextEl.focus();
        nextEl.select();
        return;
      }
    }
  };

  return (
    <div className="space-y-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
          {group.title}
        </h3>
        <span className="text-[11px] font-semibold text-slate-500">
          Câu {group.questions[0].number}–{group.questions[group.questions.length - 1].number}
        </span>
      </div>

      <div className="space-y-4 text-[1em] leading-[2.15]">
        {group.paragraphs.map((para, pIdx) => {
          const nodes: React.ReactNode[] = [];
          const re = /\((\d+)\)\s*_{3,}/g;
          let lastIdx = 0;
          let m: RegExpExecArray | null;
          let segIdx = 0;

          while ((m = re.exec(para)) !== null) {
            if (m.index > lastIdx) {
              const textChunk = para.slice(lastIdx, m.index);
              nodes.push(
                <HighlightableText
                  key={`t-${pIdx}-${segIdx}`}
                  blockId={`cloze-${group.id}-${pIdx}-${segIdx}`}
                  text={textChunk}
                  as="span"
                />
              );
              segIdx++;
            }

            const qNum = Number(m[1]);
            const q = group.questionsByNumber[qNum];
            if (!q) {
              nodes.push(<span key={`raw-${pIdx}-${segIdx}`}>{m[0]}</span>);
            } else {
              const isLockedCorrect = Boolean(retryOnlyIds && !retryOnlyIds.has(q.id));
              const rawVal = typeof answers[q.id] === 'string' ? (answers[q.id] as string) : '';
              const res = gradedResults?.[q.id];
              const isFocused = focusedQuestionId === q.id;
              const widthPx = Math.max(88, Math.min(200, (rawVal.length + 3) * 9));

              let borderClass = isFocused
                ? 'border-indigo-600 ring-2 ring-indigo-500/20'
                : rawVal.trim()
                ? 'border-indigo-400 bg-indigo-50/40'
                : 'border-slate-400';
              if (res) {
                borderClass = res.isCorrect
                  ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                  : 'border-rose-500 bg-rose-50 text-rose-900';
              } else if (isLockedCorrect) {
                borderClass = 'border-emerald-400 bg-emerald-50 text-emerald-800';
              }

              nodes.push(
                <span key={`blank-${q.id}`} id={`question-anchor-${q.id}`} className="inline-flex items-baseline gap-1">
                  <input
                    type="text"
                    id={`cloze-input-${q.number}`}
                    data-question-id={q.id}
                    disabled={submitted || isLockedCorrect}
                    value={rawVal}
                    onFocus={() => setFocusedQuestionId(q.id)}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        advanceToNextBlank(q.number);
                      }
                    }}
                    placeholder={String(q.number)}
                    aria-label={`Câu ${q.number}`}
                    style={{ width: `${widthPx}px` }}
                    className={`inline-cloze-input ${borderClass}`}
                  />
                  {res && !res.isCorrect && (
                    <span className="rounded bg-indigo-100 px-1.5 py-0.5 font-mono text-[11px] font-extrabold text-indigo-800">
                      → {res.correctDisplay}
                    </span>
                  )}
                  {res && res.isCorrect && (
                    <CheckCircle2 className="inline h-3.5 w-3.5 shrink-0 text-emerald-600 self-center" />
                  )}
                </span>
              );
            }
            lastIdx = m.index + m[0].length;
            segIdx++;
          }

          if (lastIdx < para.length) {
            nodes.push(
              <HighlightableText
                key={`t-end-${pIdx}`}
                blockId={`cloze-${group.id}-${pIdx}-end`}
                text={para.slice(lastIdx)}
                as="span"
              />
            );
          }

          return (
            <p key={pIdx} className="text-left">
              {nodes}
            </p>
          );
        })}
      </div>

      {/* Hints in Practice mode */}
      {showHints && !submitted && (
        <div className="rounded-xl border border-amber-200 bg-amber-50/75 p-3 space-y-1.5 text-xs text-amber-900">
          <div className="font-extrabold">Gợi ý từ khóa:</div>
          {group.questions
            .filter((q) => (!retryOnlyIds || retryOnlyIds.has(q.id)) && q.hintVi)
            .map((q) => (
              <div key={q.id}>
                <strong className="font-mono">({q.number})</strong> {q.hintVi}
              </div>
            ))}
        </div>
      )}

      {/* Post-submit structured explanation cards */}
      {submitted && gradedResults && (
        <div className="space-y-2.5 pt-2">
          {group.questions.map((q) => {
            const res = gradedResults[q.id];
            if (!res) return null;
            return (
              <div key={q.id}>
                <div className="text-xs font-extrabold text-slate-700">Câu {q.number}</div>
                <AcademicExplanationCard
                  res={res}
                  questionNumber={q.number}
                  isListeningPart={props.isListeningPart}
                  evidenceStartSec={props.getEvidenceStartSec?.(q.number)}
                  onPlayEvidence={props.onPlayEvidence}
                  onScrollToScript={props.onScrollToScript}
                  onJumpToPassageRef={props.onJumpToPassageRef}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ---------- 2. STICKY BLUE-HEADER INTERACTIVE RADIO MATRIX TABLE ---------- */
function RadioMatrixView({ group, props }: { group: RadioMatrixGroup; props: SharedRenderProps }) {
  const { answers, setAnswer, flaggedQuestions, toggleFlag, focusedQuestionId, setFocusedQuestionId, showHints, submitted, gradedResults } = props;

  const hasLongLegend =
    !group.companyLegend &&
    group.optionLegend.some((o) => o.text.trim() !== o.label.trim());

  return (
    <div className="space-y-2.5 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
          {group.title}
        </h3>
        {hasLongLegend && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-medium text-slate-600">
            {group.optionLegend.map((o) => (
              <span key={o.label}>
                <strong className="font-mono font-extrabold text-indigo-700">{o.label}</strong>: {o.text}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Compact 3-Column List of Companies Legend (IELTS-R02 Q36-40) */}
      {group.companyLegend && group.companyLegend.length > 0 && (
        <div
          id="company-legend-box"
          className="exam-surface-card rounded-xl border border-indigo-200/80 bg-indigo-50/35 p-3 space-y-1.5"
        >
          <div className="text-[11px] font-extrabold uppercase tracking-wider text-indigo-800">
            List of Companies
          </div>
          <div className="grid grid-cols-2 gap-x-3 gap-y-1.5 sm:grid-cols-3 text-xs">
            {group.companyLegend.map((c) => (
              <div key={c.label} className="flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 shrink-0 items-center justify-center rounded bg-indigo-600 font-mono text-[11px] font-extrabold text-white">
                  {c.label}
                </span>
                <span className="font-semibold text-slate-800 truncate">{c.name}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-slate-300 shadow-2xs">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10">
            <tr className="bg-indigo-600 text-white">
              <th className="px-3.5 py-2.5 text-xs font-extrabold uppercase tracking-wider">
                Nhận định / Câu hỏi
              </th>
              {group.optionLabels.map((lbl) => (
                <th
                  key={lbl}
                  className="w-12 sm:w-14 border-l border-indigo-500/70 px-1.5 py-2.5 text-center font-mono text-xs font-extrabold"
                >
                  {lbl}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {group.questions.map((q) => {
              const selectedVal = typeof answers[q.id] === 'string' ? (answers[q.id] as string) : '';
              const res = gradedResults?.[q.id];
              const flagged = flaggedQuestions[q.id];
              const isFocused = focusedQuestionId === q.id;

              return (
                <React.Fragment key={q.id}>
                  <tr
                    id={`question-anchor-${q.id}`}
                    data-question-id={q.id}
                    onClick={() => setFocusedQuestionId(q.id)}
                    className={`transition even:bg-slate-50/50 hover:bg-indigo-50/35 ${
                      res
                        ? res.isCorrect
                          ? 'bg-emerald-50/40'
                          : 'bg-rose-50/35'
                        : isFocused
                        ? 'bg-indigo-50/55'
                        : ''
                    }`}
                  >
                    <td className="px-3.5 py-2.5 text-[0.95em] leading-snug">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-start gap-2">
                          <span className="mt-0.5 inline-flex h-5 min-w-[1.5rem] shrink-0 items-center justify-center rounded bg-slate-900 px-1 font-mono text-[11px] font-extrabold text-white">
                            {q.number}
                          </span>
                          <HighlightableText
                            blockId={`q-${q.id}-prompt`}
                            text={q.prompt}
                            as="span"
                            className="font-medium"
                          />
                        </div>
                        <button
                          type="button"
                          data-hl-ignore="true"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleFlag(q.id);
                          }}
                          title="Đánh dấu xem lại"
                          className={`shrink-0 rounded p-1 transition ${
                            flagged
                              ? 'bg-amber-100 text-amber-700'
                              : 'text-slate-300 hover:bg-slate-100 hover:text-slate-600'
                          }`}
                        >
                          <Flag className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>

                    {group.optionLabels.map((lbl) => {
                      const isChecked = selectedVal === lbl;
                      const isOfficialChoice = Boolean(
                        res &&
                          res.correctDisplay
                            .split('/')
                            .map((x) => x.trim().toUpperCase())
                            .includes(lbl.toUpperCase())
                      );

                      let ringCls = isChecked
                        ? 'border-indigo-600 bg-indigo-600'
                        : 'border-slate-300 bg-white hover:border-indigo-400';
                      if (res) {
                        if (isOfficialChoice) {
                          ringCls = 'border-emerald-600 bg-emerald-600';
                        } else if (isChecked && !res.isCorrect) {
                          ringCls = 'border-rose-600 bg-rose-600';
                        } else {
                          ringCls = 'border-slate-300 bg-white opacity-50';
                        }
                      }

                      return (
                        <td
                          key={lbl}
                          className="border-l border-slate-200 px-1 py-2 text-center align-middle"
                        >
                          <button
                            type="button"
                            role="radio"
                            aria-checked={isChecked}
                            aria-label={`Câu ${q.number} chọn ${lbl}`}
                            disabled={submitted}
                            onClick={(e) => {
                              e.stopPropagation();
                              setFocusedQuestionId(q.id);
                              setAnswer(q.id, lbl);
                            }}
                            className={`mx-auto flex h-5.5 w-5.5 items-center justify-center rounded-full border-2 transition ${ringCls}`}
                          >
                            {(isChecked || isOfficialChoice) && (
                              <span className="h-2 w-2 rounded-full bg-white" />
                            )}
                          </button>
                        </td>
                      );
                    })}
                  </tr>

                  {((showHints && !submitted && q.hintVi) || res) && (
                    <tr className="bg-slate-50/70">
                      <td colSpan={group.optionLabels.length + 1} className="px-3.5 py-2 text-xs">
                        {res ? (
                          <AcademicExplanationCard
                            res={res}
                            questionNumber={q.number}
                            isListeningPart={props.isListeningPart}
                            evidenceStartSec={props.getEvidenceStartSec?.(q.number)}
                            onPlayEvidence={props.onPlayEvidence}
                            onScrollToScript={props.onScrollToScript}
                            onJumpToPassageRef={props.onJumpToPassageRef}
                          />
                        ) : (
                          <span className="text-amber-800">
                            <strong>Gợi ý:</strong> {q.hintVi}
                          </span>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- 3. ZERO-TRUNCATION DRAG-AND-DROP + CLICK-TO-PLACE CHIPS ---------- */
function ChipMatchingView({ group, props }: { group: ChipMatchingGroup; props: SharedRenderProps }) {
  const { answers, setAnswer, flaggedQuestions, toggleFlag, focusedQuestionId, setFocusedQuestionId, showHints, submitted, gradedResults } = props;
  const [armedLabel, setArmedLabel] = useState<string | null>(null);
  const [dragOverSlot, setDragOverSlot] = useState<string | null>(null);
  const [compactPool, setCompactPool] = useState(false);

  const usedLabels = new Set<string>();
  group.questions.forEach((q) => {
    const v = answers[q.id];
    if (typeof v === 'string' && v.trim()) {
      usedLabels.add(v.trim());
    }
  });

  const placeChoice = (qId: string, label: string) => {
    if (submitted) return;
    setAnswer(qId, label);
    setFocusedQuestionId(qId);
    setArmedLabel(null);
  };

  return (
    <div className="space-y-4 py-2">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-2">
        <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
          {group.title}
        </h3>
        <div className="flex items-center gap-2">
          {armedLabel && !submitted && (
            <span className="inline-flex items-center gap-1 rounded-full bg-indigo-100 px-2.5 py-0.5 text-[11px] font-bold text-indigo-800">
              Đang chọn [{armedLabel}] — Bấm vào ô trống
              <button type="button" onClick={() => setArmedLabel(null)}>
                <X className="h-3 w-3" />
              </button>
            </span>
          )}
          <button
            type="button"
            id={`toggle-pool-compact-${group.id}`}
            onClick={() => setCompactPool((v) => !v)}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-0.5 text-[11px] font-bold text-slate-600 hover:bg-slate-100"
          >
            <ChevronsUpDown className="h-3 w-3" />
            {compactPool ? 'Xem đủ' : 'Thu gọn'}
          </button>
        </div>
      </div>

      {group.exampleItem && (
        <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700 leading-relaxed">
          <span className="mr-1.5 inline-flex items-center rounded bg-slate-800 px-1.5 py-0.5 font-mono text-[10px] font-bold text-white">
            0 = {group.exampleItem.label}
          </span>
          {group.exampleItem.text.replace(/^\(Example\s*\d*\)\s*/i, '')}
        </div>
      )}

      {/* Draggable / Clickable Pool — 100% Full Readable Text by Default */}
      <div className="exam-surface-card rounded-xl border border-slate-200 bg-slate-50/80 p-3 space-y-2">
        <div className="text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
          {group.poolTitle} (Kéo thả hoặc bấm chọn)
        </div>
        <div className={compactPool ? 'grid grid-cols-1 gap-1.5 sm:grid-cols-2' : 'grid grid-cols-1 gap-2'}>
          {group.choices.map((c) => {
            const isUsed = usedLabels.has(c.label);
            const isArmed = armedLabel === c.label;
            return (
              <button
                key={c.label}
                type="button"
                draggable={!submitted && !isUsed}
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', c.label);
                  setArmedLabel(c.label);
                }}
                onClick={() => {
                  if (submitted || isUsed) return;
                  setArmedLabel((prev) => (prev === c.label ? null : c.label));
                }}
                disabled={submitted}
                className={`flex items-start gap-2.5 rounded-lg border px-3 py-2.5 text-left text-xs transition ${
                  isArmed
                    ? 'border-indigo-600 bg-indigo-50 ring-2 ring-indigo-500/25'
                    : isUsed
                    ? 'border-slate-200 bg-slate-100/70 text-slate-400 opacity-55'
                    : 'border-slate-300 bg-white text-slate-800 shadow-2xs hover:border-indigo-400 cursor-grab active:cursor-grabbing'
                }`}
              >
                <span
                  className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded font-mono text-[11px] font-extrabold ${
                    isUsed ? 'bg-slate-200 text-slate-500' : 'bg-indigo-600 text-white'
                  }`}
                >
                  {isUsed ? <Check className="h-3 w-3" /> : c.label}
                </span>
                <span className={compactPool ? 'line-clamp-2 leading-snug' : 'leading-relaxed whitespace-normal'}>
                  {c.text}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Drop Slots */}
      <div className="divide-y divide-slate-200">
        {group.questions.map((q) => {
          const val = typeof answers[q.id] === 'string' ? (answers[q.id] as string) : '';
          const placedChoice = val ? group.choices.find((c) => c.label === val) : null;
          const res = gradedResults?.[q.id];
          const flagged = flaggedQuestions[q.id];
          const isFocused = focusedQuestionId === q.id;
          const isOver = dragOverSlot === q.id;

          return (
            <div
              key={q.id}
              id={`question-anchor-${q.id}`}
              data-question-id={q.id}
              onDragOver={(e) => {
                if (submitted) return;
                e.preventDefault();
                setDragOverSlot(q.id);
              }}
              onDragLeave={() => setDragOverSlot(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverSlot(null);
                const lbl = e.dataTransfer.getData('text/plain');
                if (lbl) placeChoice(q.id, lbl);
              }}
              onClick={() => {
                setFocusedQuestionId(q.id);
                if (armedLabel && !submitted) {
                  placeChoice(q.id, armedLabel);
                }
              }}
              className={`py-3 transition ${isFocused ? 'bg-indigo-50/30 -mx-2 px-2 rounded-lg' : ''}`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className="inline-flex h-6 min-w-[2.25rem] items-center justify-center rounded-md bg-slate-900 px-1.5 font-mono text-xs font-extrabold text-white">
                    {q.number}
                  </span>
                  <HighlightableText
                    blockId={`q-${q.id}-prompt`}
                    text={q.prompt}
                    className="text-[0.95em] font-semibold"
                  />
                </div>
                <button
                  type="button"
                  data-hl-ignore="true"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleFlag(q.id);
                  }}
                  className={`rounded p-1 ${
                    flagged ? 'bg-amber-100 text-amber-700' : 'text-slate-300 hover:text-slate-600'
                  }`}
                >
                  <Flag className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="mt-2">
                {placedChoice ? (
                  <button
                    type="button"
                    disabled={submitted}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!submitted) setAnswer(q.id, '');
                    }}
                    title={submitted ? undefined : 'Bấm để trả lại vào danh sách'}
                    className={`flex w-full items-start justify-between gap-2 rounded-lg border-2 px-3 py-2 text-left text-xs font-semibold transition ${
                      res
                        ? res.isCorrect
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-900'
                          : 'border-rose-500 bg-rose-50 text-rose-900'
                        : 'border-indigo-500 bg-indigo-50 text-indigo-950 hover:bg-indigo-100'
                    }`}
                  >
                    <span className="flex items-start gap-2 min-w-0">
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded bg-indigo-600 font-mono text-[11px] font-extrabold text-white">
                        {placedChoice.label}
                      </span>
                      <span className="leading-relaxed whitespace-normal">{placedChoice.text}</span>
                    </span>
                    {!submitted && <X className="mt-0.5 h-3.5 w-3.5 shrink-0 text-indigo-600" />}
                  </button>
                ) : (
                  <div
                    className={`flex items-center gap-2 rounded-lg border-2 border-dashed px-3 py-2 text-xs font-semibold transition ${
                      isOver || armedLabel
                        ? 'border-indigo-500 bg-indigo-50 text-indigo-700 cursor-pointer'
                        : 'border-slate-300 text-slate-400'
                    }`}
                  >
                    <GripHorizontal className="h-4 w-4" />
                    <span>
                      {armedLabel
                        ? `Bấm để đặt lựa chọn [${armedLabel}] vào vị trí ${q.number}`
                        : `Kéo thả đáp án hoặc bấm chọn thẻ ở trên cho vị trí ${q.number}`}
                    </span>
                  </div>
                )}
              </div>

              {showHints && !submitted && q.hintVi && (
                <p className="mt-1.5 text-xs text-amber-800">
                  <strong>Gợi ý:</strong> {q.hintVi}
                </p>
              )}

              {res && (
                <div className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                  <ResultBadge res={res} />
                  <span className="font-mono font-bold text-indigo-800">
                    Đáp án chuẩn: {res.correctDisplay}
                  </span>
                  {res.explanationVi && <span className="text-slate-600">— {res.explanationVi}</span>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- 4. SLEEK ERROR CORRECTION TABLE (Q51-55) ---------- */
function ErrorCorrectionTableView({
  group,
  props,
}: {
  group: ErrorCorrectionTableGroup;
  props: SharedRenderProps;
}) {
  const { answers, setAnswer, flaggedQuestions, toggleFlag, setFocusedQuestionId, submitted, gradedResults, showHints } = props;

  return (
    <div className="space-y-3 py-2">
      <div className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
        Sửa lỗi đoạn văn (Line · Mistake · Correction — chấm không phân biệt thứ tự)
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-300">
        <table className="w-full border-collapse text-left text-xs">
          <thead className="sticky top-0 z-10">
            <tr className="bg-indigo-600 text-white">
              <th className="w-16 px-3 py-2.5 font-extrabold">Câu</th>
              <th className="w-20 border-l border-indigo-500/70 px-2 py-2.5 font-extrabold">Dòng</th>
              <th className="border-l border-indigo-500/70 px-3 py-2.5 font-extrabold">
                Từ sai (0.1đ)
              </th>
              <th className="border-l border-indigo-500/70 px-3 py-2.5 font-extrabold">
                Sửa lại (+0.1đ)
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {group.questions.map((q) => {
              const obj =
                answers[q.id] && typeof answers[q.id] === 'object'
                  ? (answers[q.id] as { line?: string; mistake?: string; correction?: string })
                  : {};
              const res = gradedResults?.[q.id];
              const flagged = flaggedQuestions[q.id];
              return (
                <React.Fragment key={q.id}>
                  <tr id={`question-anchor-${q.id}`} data-question-id={q.id} className="even:bg-slate-50/50 hover:bg-indigo-50/30">
                    <td className="px-3 py-2">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono font-extrabold text-slate-900">{q.number}</span>
                        <button
                          type="button"
                          onClick={() => toggleFlag(q.id)}
                          className={flagged ? 'text-amber-600' : 'text-slate-300 hover:text-slate-500'}
                        >
                          <Flag className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                    <td className="border-l border-slate-200 px-2 py-2">
                      <input
                        type="number"
                        min={1}
                        max={30}
                        disabled={submitted}
                        value={obj.line || ''}
                        onFocus={() => setFocusedQuestionId(q.id)}
                        onChange={(e) => setAnswer(q.id, { ...obj, line: e.target.value })}
                        placeholder="Dòng"
                        className="w-full rounded border border-slate-300 px-2 py-1 font-mono font-bold focus:border-indigo-600 focus:outline-none"
                      />
                    </td>
                    <td className="border-l border-slate-200 px-2 py-2">
                      <input
                        type="text"
                        disabled={submitted}
                        value={obj.mistake || ''}
                        onFocus={() => setFocusedQuestionId(q.id)}
                        onChange={(e) => setAnswer(q.id, { ...obj, mistake: e.target.value })}
                        placeholder="Từ sai..."
                        className="w-full rounded border border-slate-300 px-2 py-1 font-semibold focus:border-indigo-600 focus:outline-none"
                      />
                    </td>
                    <td className="border-l border-slate-200 px-2 py-2">
                      <input
                        type="text"
                        disabled={submitted}
                        value={obj.correction || ''}
                        onFocus={() => setFocusedQuestionId(q.id)}
                        onChange={(e) => setAnswer(q.id, { ...obj, correction: e.target.value })}
                        placeholder="Từ đúng..."
                        className="w-full rounded border border-slate-300 px-2 py-1 font-semibold focus:border-indigo-600 focus:outline-none"
                      />
                    </td>
                  </tr>
                  {((showHints && !submitted && q.hintVi) || res) && (
                    <tr className="bg-slate-50/70">
                      <td colSpan={4} className="px-3 py-1.5 text-[11px]">
                        {res ? (
                          <div className="flex flex-wrap items-center gap-2">
                            <ResultBadge res={res} />
                            <span className="font-mono font-bold text-indigo-800">{res.correctDisplay}</span>
                            {res.explanationVi && <span className="text-slate-600">— {res.explanationVi}</span>}
                          </div>
                        ) : (
                          <span className="text-amber-800">
                            <strong>Gợi ý:</strong> {q.hintVi}
                          </span>
                        )}
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

/* ---------- 5. ZERO-CLUTTER STANDARD QUESTIONS ---------- */
function StandardQuestionListView({
  group,
  props,
}: {
  group: StandardQuestionGroup;
  props: SharedRenderProps;
}) {
  const { answers, setAnswer, flaggedQuestions, toggleFlag, focusedQuestionId, setFocusedQuestionId, showHints, submitted, gradedResults, writingEvaluations, modelAnswers } = props;

  return (
    <div className="divide-y divide-slate-200">
      {group.questions.map((q: ExamQuestion) => {
        const val = answers[q.id];
        const res = gradedResults?.[q.id];
        const flagged = flaggedQuestions[q.id];
        const isFocused = focusedQuestionId === q.id;
        const writingEval = writingEvaluations.find((w) => w.questionId === q.id);

        const label =
          q.endNumber && q.endNumber > q.number
            ? `${q.number}–${q.endNumber}`
            : q.type === 'writing'
            ? 'Writing'
            : String(q.number);

        const useTwoColMcq =
          q.type === 'mcq' &&
          q.options &&
          q.options.length === 4 &&
          q.options.every((o) => o.text.length <= 75);

        const inputText = typeof val === 'string' ? val : '';
        const inputWordCount = countWords(inputText);
        const inputExceeded = Boolean(q.maxWords && inputWordCount > q.maxWords);

        return (
          <div
            key={q.id}
            id={`question-anchor-${q.id}`}
            data-question-id={q.id}
            onClick={() => setFocusedQuestionId(q.id)}
            className={`py-4 transition ${
              isFocused ? 'bg-indigo-50/25 -mx-2 px-2 rounded-lg' : ''
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-start gap-2.5 min-w-0">
                <span className="mt-0.5 inline-flex h-6 min-w-[2rem] shrink-0 items-center justify-center rounded-md bg-indigo-600 px-1.5 font-mono text-xs font-extrabold text-white">
                  {label}
                </span>
                <div className="space-y-0.5">
                  <HighlightableText
                    blockId={`q-${q.id}-prompt`}
                    text={q.prompt}
                    as="p"
                    className="text-[0.98em] font-semibold leading-snug"
                  />
                  <span className="text-[11px] font-medium text-slate-500">({q.points} điểm)</span>
                </div>
              </div>
              <button
                type="button"
                data-hl-ignore="true"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleFlag(q.id);
                }}
                title="Đánh dấu xem lại (Alt+F)"
                className={`shrink-0 rounded p-1 transition ${
                  flagged
                    ? 'bg-amber-100 text-amber-700'
                    : 'text-slate-300 hover:bg-slate-100 hover:text-slate-600'
                }`}
              >
                <Flag className="h-3.5 w-3.5" />
              </button>
            </div>

            {showHints && !submitted && (q.hintVi || q.sampleOutlineVi) && (
              <div className="mt-2 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-2 text-xs whitespace-pre-line text-amber-900">
                <strong>Gợi ý: </strong>
                {q.hintVi || q.sampleOutlineVi}
              </div>
            )}

            {/* Compact Uncluttered MCQ (2-col for short options, 1-col for long options) */}
            {q.type === 'mcq' && q.options && (
              <div
                className={`mt-2.5 pl-2 sm:pl-9 ${
                  useTwoColMcq ? 'grid grid-cols-1 gap-1.5 sm:grid-cols-2' : 'space-y-1'
                }`}
              >
                {q.options.map((opt) => {
                  const checked = val === opt.label;
                  return (
                    <label
                      key={opt.label}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-[0.93em] transition ${
                        checked
                          ? 'bg-indigo-50 text-indigo-950 font-semibold ring-1 ring-indigo-300'
                          : 'hover:bg-slate-100/80'
                      }`}
                    >
                      <input
                        type="radio"
                        name={q.id}
                        disabled={submitted}
                        checked={checked}
                        onChange={() => setAnswer(q.id, opt.label)}
                        className="mt-1 h-4 w-4 shrink-0 accent-indigo-600"
                      />
                      <span className="leading-snug">
                        <strong className="mr-1.5 font-mono font-extrabold text-indigo-700">
                          {opt.label}.
                        </strong>
                        <HighlightableText
                          blockId={`q-${q.id}-opt-${opt.label}`}
                          text={opt.text}
                          as="span"
                        />
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {/* Compact Multi-select */}
            {q.type === 'multi-select' && q.options && (
              <div className="mt-2.5 space-y-1 pl-2 sm:pl-9">
                <div className="pb-1 text-[11px] font-bold text-indigo-700">
                  Chọn {q.selectCount || 2} đáp án (Đã chọn {Array.isArray(val) ? val.length : 0})
                </div>
                {q.options.map((opt) => {
                  const arr = Array.isArray(val) ? (val as string[]) : [];
                  const checked = arr.includes(opt.label);
                  const maxReached = !checked && arr.length >= (q.selectCount || 2);
                  return (
                    <label
                      key={opt.label}
                      className={`flex cursor-pointer items-start gap-2.5 rounded-lg px-2.5 py-1.5 text-[0.93em] transition ${
                        checked
                          ? 'bg-indigo-50 text-indigo-950 font-semibold'
                          : maxReached
                          ? 'opacity-45 cursor-not-allowed'
                          : 'hover:bg-slate-100/80'
                      }`}
                    >
                      <input
                        type="checkbox"
                        disabled={submitted || maxReached}
                        checked={checked}
                        onChange={() => {
                          const next = checked
                            ? arr.filter((x) => x !== opt.label)
                            : [...arr, opt.label];
                          setAnswer(q.id, next);
                        }}
                        className="mt-1 h-4 w-4 shrink-0 accent-indigo-600"
                      />
                      <span className="leading-snug">
                        <strong className="mr-1.5 font-mono font-extrabold text-indigo-700">
                          {opt.label}.
                        </strong>
                        <HighlightableText
                          blockId={`q-${q.id}-opt-${opt.label}`}
                          text={opt.text}
                          as="span"
                        />
                      </span>
                    </label>
                  );
                })}
              </div>
            )}

            {/* Standalone Short Answer Input with Live Word-Count Badge INSIDE Input */}
            {q.type === 'input' && (
              <div className="mt-2.5 pl-2 sm:pl-9">
                <div className="relative flex w-full max-w-lg items-center">
                  <input
                    type="text"
                    id={`short-input-${q.number}`}
                    disabled={submitted}
                    value={inputText}
                    onChange={(e) => setAnswer(q.id, e.target.value)}
                    placeholder={q.placeholder || 'Nhập đáp án...'}
                    className={`w-full rounded-lg border bg-white py-2 pl-3 text-sm font-semibold text-slate-900 focus:outline-none disabled:bg-slate-100 ${
                      q.maxWords ? 'pr-36' : 'pr-3'
                    } ${
                      inputExceeded
                        ? 'border-rose-500 ring-2 ring-rose-500/20 focus:border-rose-600'
                        : 'border-slate-300 focus:border-indigo-600'
                    }`}
                  />
                  {q.maxWords && (
                    <span
                      id={`word-count-badge-${q.number}`}
                      className={`pointer-events-none absolute right-2 rounded-md px-2 py-0.5 font-mono text-[11px] font-bold transition ${
                        inputWordCount === 0
                          ? 'bg-slate-100 text-slate-500'
                          : inputExceeded
                          ? 'bg-rose-100 text-rose-700 ring-1 ring-rose-300'
                          : 'bg-emerald-100 text-emerald-800 ring-1 ring-emerald-200'
                      }`}
                    >
                      {inputExceeded
                        ? `${inputWordCount}/${q.maxWords} từ · Quá giới hạn`
                        : `${inputWordCount}/${q.maxWords} từ`}
                    </span>
                  )}
                </div>
              </div>
            )}

            {/* Writing Task Editor */}
            {q.type === 'writing' && (
              <div className="mt-3 space-y-2.5">
                {q.rubricCriteria && (
                  <div className="exam-surface-card rounded-lg bg-slate-50 p-3 text-xs text-slate-600 space-y-0.5">
                    <div className="font-bold text-slate-800">Tiêu chí chấm điểm:</div>
                    {q.rubricCriteria.map((rc, i) => (
                      <div key={i}>• {rc}</div>
                    ))}
                  </div>
                )}
                <textarea
                  rows={q.writingType === 'essay' ? 14 : 9}
                  disabled={submitted}
                  value={inputText}
                  onChange={(e) => setAnswer(q.id, e.target.value)}
                  placeholder={
                    q.writingType === 'table-report'
                      ? 'Write your 150–200 word academic report summarizing the key trends...'
                      : 'Write your essay of at least 300 words with clear arguments and examples...'
                  }
                  className="w-full rounded-xl border border-slate-300 bg-white p-3.5 text-sm leading-relaxed text-slate-900 focus:border-indigo-600 focus:outline-none disabled:bg-slate-50"
                />
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-500">
                    Yêu cầu: <strong>{q.targetWordsLabel || `${q.minWords || 150}+ từ`}</strong>
                  </span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 font-mono font-bold ${
                      inputWordCount >= (q.minWords || 150)
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {inputWordCount} words
                  </span>
                </div>
              </div>
            )}

            {/* Post-submit Feedback */}
            {res && (
              <div className="mt-3 space-y-2.5 pl-1 sm:pl-9">
                <AcademicExplanationCard
                  res={res}
                  questionNumber={q.number}
                  isListeningPart={props.isListeningPart}
                  evidenceStartSec={props.getEvidenceStartSec?.(q.number)}
                  onPlayEvidence={props.onPlayEvidence}
                  onScrollToScript={props.onScrollToScript}
                  onJumpToPassageRef={props.onJumpToPassageRef}
                />

                {writingEval && writingEval.criteria.length > 0 && (
                  <div className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3.5 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-extrabold text-indigo-700">
                        AI Examiner 4 Tiêu Chí
                      </span>
                      <span className="rounded-full bg-indigo-600 px-2.5 py-0.5 font-bold text-white">
                        {writingEval.bandEquivalent}
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {writingEval.criteria.map((c) => (
                        <div key={c.criterion} className="rounded-lg bg-white p-2.5 ring-1 ring-slate-200">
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
                  </div>
                )}

                {modelAnswers[q.id] && (
                  <details className="rounded-lg border border-emerald-200 bg-emerald-50/40 p-2.5 text-xs">
                    <summary className="cursor-pointer font-bold text-emerald-800">
                      Xem bài mẫu C2 / Band 8.5+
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
    </div>
  );
}

export function CdIeltsQuestionGroups({
  groups,
  ...props
}: { groups: QuestionGroup[] } & SharedRenderProps) {
  if (groups.length === 0) {
    return (
      <div className="py-12 text-center text-sm font-semibold text-slate-500">
        Không còn câu hỏi cần làm lại ở phần này. Hãy chuyển sang Part khác.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {groups.map((g) => {
        if (g.kind === 'heading-matching') {
          return <HeadingMatchingView key={g.id} group={g} props={props} />;
        }
        if (g.kind === 'inline-cloze') {
          return <InlineClozeView key={g.id} group={g} props={props} />;
        }
        if (g.kind === 'radio-matrix') {
          return <RadioMatrixView key={g.id} group={g} props={props} />;
        }
        if (g.kind === 'chip-matching') {
          return <ChipMatchingView key={g.id} group={g} props={props} />;
        }
        if (g.kind === 'error-correction-table') {
          return <ErrorCorrectionTableView key={g.id} group={g} props={props} />;
        }
        return <StandardQuestionListView key={g.id} group={g} props={props} />;
      })}
    </div>
  );
}

'use client';

import React from 'react';
import Link from 'next/link';
import {
  X,
  Clock,
  Crown,
  Lock,
  Sparkles,
  ArrowRight,
  History,
  CheckCircle2,
} from 'lucide-react';
import { ExamSubmission, ExamSummary } from '@/types/exam';

function formatDur(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}p ${String(s).padStart(2, '0')}s`;
}

export function ExamStartModal({
  exam,
  submissions,
  isVip,
  onClose,
  onUpgradeVip,
}: {
  exam: ExamSummary | null;
  submissions: ExamSubmission[];
  isVip: boolean;
  onClose: () => void;
  onUpgradeVip: () => void;
}) {
  if (!exam) return null;

  const locked = exam.access === 'vip' && !isVip;
  const pastAttempts = submissions.filter((s) => s.examSlug === exam.slug).slice(0, 5);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        id="exam-start-modal"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50/80 px-5 py-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              {exam.access === 'free' ? (
                <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                  Miễn phí
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-bold text-white">
                  <Crown className="h-3 w-3" /> VIP
                </span>
              )}
              <span className="text-xs font-semibold text-indigo-700">
                {exam.category} · {exam.level}
              </span>
            </div>
            <h2 className="text-base sm:text-lg font-extrabold text-slate-900 leading-snug">
              {exam.title}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          <p className="text-xs leading-relaxed text-slate-600">{exam.subtitle}</p>

          <div className="flex flex-wrap gap-2 text-xs font-semibold text-slate-700">
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
              <Clock className="h-3.5 w-3.5 text-indigo-600" />
              {exam.durationMin} phút
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
              {exam.questionCount} câu hỏi
            </span>
            <span className="rounded-lg bg-slate-100 px-2.5 py-1">{exam.provinceOrSource}</span>
          </div>

          {pastAttempts.length > 0 && (
            <div className="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
              <div className="flex items-center gap-1.5 border-b border-slate-200 px-3.5 py-2 text-xs font-bold text-slate-800">
                <History className="h-3.5 w-3.5 text-indigo-600" />
                Lịch sử các lần làm bài gần nhất ({pastAttempts.length})
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-[11px]">
                  <thead className="text-slate-500">
                    <tr>
                      <th className="px-3.5 py-1.5 font-semibold">Ngày</th>
                      <th className="px-3 py-1.5 font-semibold">Điểm</th>
                      <th className="px-3 py-1.5 font-semibold">Thời gian</th>
                      <th className="px-3.5 py-1.5 text-right font-semibold">Chi tiết</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200/70 bg-white">
                    {pastAttempts.map((s) => (
                      <tr key={s.submissionId}>
                        <td className="px-3.5 py-2 text-slate-600">
                          {new Date(s.createdAt).toLocaleDateString('vi-VN')}
                        </td>
                        <td className="px-3 py-2 font-mono font-bold text-indigo-700">
                          {s.score.toFixed(1)}/{s.maxScore.toFixed(1)} ({s.percentage}%)
                        </td>
                        <td className="px-3 py-2 text-slate-600">{formatDur(s.timeSpentSec)}</td>
                        <td className="px-3.5 py-2 text-right">
                          <Link
                            href={`/history?sub=${s.submissionId}`}
                            className="font-bold text-indigo-600 hover:underline"
                          >
                            Xem chi tiết
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Action Buttons */}
          {locked ? (
            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
              <Link
                href={`/exam/${exam.slug}`}
                onClick={onClose}
                className="rounded-xl border border-slate-200 px-4 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                Xem cấu trúc đề
              </Link>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onUpgradeVip();
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-amber-500 px-4 py-2.5 text-xs font-extrabold text-white hover:bg-amber-600"
              >
                <Lock className="h-3.5 w-3.5" />
                Mở khóa VIP (VietQR / PIN)
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 pt-2 border-t border-slate-100">
              <Link
                href={`/exam/${exam.slug}?mode=practice`}
                id="modal-start-practice-btn"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-xs font-extrabold text-indigo-800 transition hover:bg-indigo-100"
              >
                <Sparkles className="h-4 w-4 text-indigo-600" />
                Luyện Tập (Practice)
              </Link>
              <Link
                href={`/exam/${exam.slug}?mode=real`}
                id="modal-start-real-btn"
                onClick={onClose}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-indigo-700"
              >
                {pastAttempts.length > 0 ? 'Thử lại (Thi Thật)' : 'Bắt đầu làm bài (Thi Thật)'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

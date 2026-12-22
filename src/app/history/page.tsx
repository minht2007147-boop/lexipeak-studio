'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  History,
  Trophy,
  Clock,
  ArrowRight,
  LogIn,
  BarChart3,
  ShieldAlert,
  X,
  Eye,
  RotateCcw,
  Printer,
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from 'recharts';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '@/lib/firebase-client';
import { useAuth } from '@/context/AuthContext';
import { ExamSubmission } from '@/types/exam';

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}p ${String(s).padStart(2, '0')}s`;
}

function MiniRing({ pct, size = 48, stroke = 5, color = '#4F46E5', label }: { pct: number; size?: number; stroke?: number; color?: string; label?: string }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c - (Math.max(0, Math.min(100, pct)) / 100) * c;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E2E8F0" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={off} />
      </svg>
      <span className="absolute font-mono text-[11px] font-extrabold text-slate-800">{label ?? `${pct}%`}</span>
    </div>
  );
}

function HistoryPageInner() {
  const { user, loading, openAuthModal } = useAuth();
  const searchParams = useSearchParams();
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);
  const [selectedSub, setSelectedSub] = useState<ExamSubmission | null>(null);

  useEffect(() => {
    if (!user) {
      setSubmissions([]);
      return;
    }
    const q = query(collection(db, 'submissions'), where('ownerId', '==', user.uid));
    const unsub = onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => d.data() as ExamSubmission);
        list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
        setSubmissions(list);

        const targetId = searchParams?.get('sub');
        if (targetId) {
          const matched = list.find((s) => s.submissionId === targetId);
          if (matched) setSelectedSub(matched);
        }
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'submissions');
        } catch {}
      }
    );
    return () => unsub();
  }, [user, searchParams]);

  const trendData = useMemo(() => {
    return [...submissions]
      .reverse()
      .slice(-12)
      .map((s, idx) => ({
        attempt: `#${idx + 1}`,
        date: new Date(s.createdAt).toLocaleDateString('vi-VN', {
          day: '2-digit',
          month: '2-digit',
        }),
        percentage: s.percentage,
        exam: s.examTitle.slice(0, 26),
      }));
  }, [submissions]);

  const categoryChartData = useMemo(() => {
    const map: Record<string, { sum: number; count: number }> = {};
    submissions.forEach((s) => {
      if (!map[s.category]) map[s.category] = { sum: 0, count: 0 };
      map[s.category].sum += s.percentage;
      map[s.category].count += 1;
    });
    return Object.entries(map).map(([cat, v]) => ({
      category: cat,
      avgPct: Math.round(v.sum / v.count),
      attempts: v.count,
    }));
  }, [submissions]);

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8 shadow-2xs">
          <History className="mx-auto h-10 w-10 text-indigo-600" />
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">
            Đăng nhập để xem Lịch sử làm bài & Biểu đồ năng lực
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Mọi bài nộp Chế độ Thi Thật và Luyện Tập cùng nhận xét chi tiết từ AI Writing Examiner đều được lưu trữ an toàn theo tài khoản của bạn.
          </p>
          <button
            type="button"
            id="history-signin-btn"
            onClick={openAuthModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-indigo-700"
          >
            <LogIn className="h-4 w-4" />
            Đăng nhập ngay
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Lịch Sử Làm Bài & Phân Tích Điểm Số
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Theo dõi biểu đồ tiến bộ qua từng lượt thi thực chiến và thống kê độ chính xác theo từng kỳ thi.
        </p>
      </div>

      {submissions.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center">
          <ShieldAlert className="mx-auto h-9 w-9 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-slate-900">Bạn chưa có lượt nộp bài nào</h2>
          <p className="mt-1 text-xs text-slate-500">
            Hãy chọn một đề trong Kho đề thi để bắt đầu ghi nhận dữ liệu phân tích đầu tiên.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-indigo-700"
          >
            Khám phá Kho đề thi
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div className="lg:col-span-7 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                <Trophy className="h-4 w-4 text-indigo-600" />
                Diễn biến hiệu suất qua các lần nộp bài (%)
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="date" tick={{ fontSize: 11 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Area
                      type="monotone"
                      dataKey="percentage"
                      name="Độ chính xác (%)"
                      stroke="#4F46E5"
                      fill="#C7D2FE"
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-2xl border border-slate-200 bg-white p-5">
              <div className="mb-3 flex items-center gap-2 text-sm font-bold text-slate-900">
                <BarChart3 className="h-4 w-4 text-emerald-600" />
                Điểm trung bình theo Nhóm kỳ thi (%)
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis dataKey="category" tick={{ fontSize: 10 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                    <Tooltip />
                    <Bar dataKey="avgPct" name="Trung bình (%)" fill="#4F46E5" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-4 py-3 font-bold">Đề thi</th>
                    <th className="px-4 py-3 font-bold">Chế độ</th>
                    <th className="px-4 py-3 font-bold">Tổng điểm</th>
                    <th className="px-4 py-3 font-bold">Tỷ lệ</th>
                    <th className="px-4 py-3 font-bold">Thời gian</th>
                    <th className="px-4 py-3 font-bold">Ngày nộp</th>
                    <th className="px-4 py-3 font-bold text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {submissions.map((sub) => (
                    <tr key={sub.submissionId} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900">{sub.examTitle}</div>
                        <div className="text-[11px] text-slate-500">{sub.category}</div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            sub.examMode === 'real'
                              ? 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                              : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                          }`}
                        >
                          {sub.examMode === 'real' ? 'Thi Thật' : 'Luyện Tập'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold text-slate-900">
                        {sub.score.toFixed(2)} / {sub.maxScore.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className="font-mono font-bold text-indigo-700">
                          {sub.percentage}%
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-600">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDuration(sub.timeSpentSec)}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 text-slate-500">
                        {new Date(sub.createdAt).toLocaleString('vi-VN')}
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedSub(sub)}
                          className="inline-flex items-center gap-1 font-bold text-slate-700 hover:text-indigo-600"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Xem chi tiết
                        </button>
                        <Link
                          href={`/exam/${sub.examSlug}`}
                          className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:underline"
                        >
                          Làm lại
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* Submission Detail Donut Modal */}
      {selectedSub && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          onClick={() => setSelectedSub(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 bg-slate-50 px-5 py-4">
              <div>
                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-600">
                  Báo cáo kết quả · {selectedSub.examMode === 'real' ? 'Thi Thật' : 'Luyện Tập'}
                </span>
                <h2 className="mt-0.5 text-base font-extrabold text-slate-900">
                  {selectedSub.examTitle}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSub(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-700"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-5 space-y-5">
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center">
                <MiniRing
                  size={128}
                  stroke={10}
                  pct={selectedSub.percentage}
                  color={selectedSub.percentage >= 80 ? '#10B981' : '#4F46E5'}
                  label={`${selectedSub.score.toFixed(1)}/${selectedSub.maxScore.toFixed(1)}`}
                />
                <div className="flex-1 space-y-2 text-center sm:text-left">
                  <div className="text-xl font-extrabold text-slate-900">
                    Đạt {selectedSub.percentage}% tổng điểm
                  </div>
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2 text-xs text-slate-600">
                    <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-bold text-emerald-700">
                      Đúng {selectedSub.correctCount}/{selectedSub.totalGradable} ý
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-semibold">
                      Thời gian: {formatDuration(selectedSub.timeSpentSec)}
                    </span>
                    <span className="rounded-lg bg-slate-100 px-2.5 py-1">
                      {new Date(selectedSub.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>
                </div>
              </div>

              {selectedSub.sectionScores?.length > 0 && (
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {selectedSub.sectionScores.map((sec) => {
                    const pct = sec.max > 0 ? Math.round((sec.earned / sec.max) * 100) : 0;
                    return (
                      <div key={sec.sectionId} className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                        <MiniRing pct={pct} size={46} stroke={5} color={pct >= 75 ? '#10B981' : '#4F46E5'} />
                        <div className="text-xs min-w-0">
                          <div className="truncate font-bold text-slate-900">{sec.title}</div>
                          <div className="font-mono font-semibold text-indigo-700">
                            {sec.earned.toFixed(2)} / {sec.max.toFixed(2)}đ
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {selectedSub.writingEvaluations?.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="text-xs font-extrabold uppercase tracking-wider text-indigo-700">
                    Đánh giá AI Writing Examiner
                  </h3>
                  {selectedSub.writingEvaluations.map((w, idx) => (
                    <div key={w.questionId} className="rounded-xl border border-indigo-200 bg-indigo-50/40 p-3 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-900">Writing Task {idx + 1} ({w.wordCount} từ)</span>
                        <span className="rounded-full bg-indigo-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          {w.overallScore.toFixed(2)}/{w.maxScore.toFixed(2)} · {w.bandEquivalent}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        {w.criteria.map((c) => (
                          <div key={c.criterion} className="rounded bg-white p-2 ring-1 ring-slate-200">
                            <div className="flex justify-between font-bold text-slate-800">
                              <span className="truncate">{c.criterion}</span>
                              <span className="font-mono text-indigo-700">{c.score}/{c.maxScore}</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="no-print flex flex-wrap justify-end gap-2.5 border-t border-slate-100 pt-3">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-xs font-extrabold text-indigo-800 hover:bg-indigo-100"
                >
                  <Printer className="h-3.5 w-3.5" />
                  In / Xuất Phiếu Điểm PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSub(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  Đóng
                </button>
                <Link
                  href={`/exam/${selectedSub.examSlug}?mode=practice`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  Làm lại đề này
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function HistoryPage() {
  return (
    <Suspense fallback={<div className="py-16 text-center text-sm text-slate-500">Đang tải lịch sử...</div>}>
      <HistoryPageInner />
    </Suspense>
  );
}

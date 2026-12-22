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
import { useSiteTheme } from '@/context/ThemeContext';
import { ExamSubmission } from '@/types/exam';

function formatDuration(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}p ${String(s).padStart(2, '0')}s`;
}

function MiniRing({
  pct,
  size = 48,
  stroke = 5,
  color = '#4F46E5',
  label,
  isObsidian = false,
}: {
  pct: number;
  size?: number;
  stroke?: number;
  color?: string;
  label?: string;
  isObsidian?: boolean;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const off = c - (Math.max(0, Math.min(100, pct)) / 100) * c;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={isObsidian ? 'rgba(255,255,255,0.12)' : '#E2E8F0'}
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
          strokeDasharray={c}
          strokeDashoffset={off}
          style={{ filter: isObsidian ? `drop-shadow(0 0 6px ${color})` : undefined }}
        />
      </svg>
      <span className={`absolute font-mono text-[11px] font-extrabold ${isObsidian ? 'text-white' : 'text-slate-800'}`}>
        {label ?? `${pct}%`}
      </span>
    </div>
  );
}

function HistoryPageInner() {
  const { user, loading, openAuthModal } = useAuth();
  const { isObsidian } = useSiteTheme();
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
        <div
          className={`rounded-3xl border p-8 ${
            isObsidian ? 'obsidian-glass text-white shadow-2xl' : 'border-slate-200 bg-white text-slate-900 shadow-2xs'
          }`}
        >
          <History className="mx-auto h-10 w-10 text-indigo-400" />
          <h1 className="mt-3 text-xl font-extrabold">
            Đăng nhập để xem Lịch sử làm bài &amp; Biểu đồ năng lực
          </h1>
          <p className={`mt-2 text-sm ${isObsidian ? 'text-slate-300' : 'text-slate-600'}`}>
            Mọi bài nộp Chế độ Thi Thật và Luyện Tập cùng nhận xét chi tiết từ AI Writing Examiner đều được lưu trữ an toàn theo tài khoản của bạn.
          </p>
          <button
            type="button"
            id="history-signin-btn"
            onClick={openAuthModal}
            className="mt-5 inline-flex items-center gap-2 rounded-full bg-indigo-600 px-6 py-2.5 text-sm font-bold text-white shadow-md hover:bg-indigo-500"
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
        <h1 className={`text-2xl sm:text-3xl font-extrabold ${isObsidian ? 'text-white' : 'text-slate-900'}`}>
          Lịch Sử Làm Bài &amp; Phân Tích Điểm Số
        </h1>
        <p className={`mt-1 text-sm ${isObsidian ? 'text-slate-300' : 'text-slate-600'}`}>
          Theo dõi biểu đồ tiến bộ qua từng lượt thi thực chiến và thống kê độ chính xác theo từng kỳ thi.
        </p>
      </div>

      {submissions.length === 0 ? (
        <div
          className={`rounded-2xl border p-10 text-center ${
            isObsidian ? 'obsidian-glass text-white' : 'border-slate-200 bg-white text-slate-900'
          }`}
        >
          <ShieldAlert className="mx-auto h-9 w-9 text-slate-400" />
          <h2 className="mt-3 text-base font-bold">Bạn chưa có lượt nộp bài nào</h2>
          <p className={`mt-1 text-xs ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
            Hãy chọn một đề trong Kho đề thi để bắt đầu ghi nhận dữ liệu phân tích đầu tiên.
          </p>
          <Link
            href="/"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white hover:bg-indigo-500"
          >
            Khám phá Kho đề thi
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <div
              className={`lg:col-span-7 rounded-2xl border p-5 ${
                isObsidian ? 'obsidian-glass text-white' : 'border-slate-200 bg-white text-slate-900'
              }`}
            >
              <div className="mb-3 flex items-center gap-2 text-sm font-bold">
                <Trophy className="h-4 w-4 text-amber-400" />
                Diễn biến hiệu suất qua các lần nộp bài (%)
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={trendData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isObsidian ? 'rgba(148,163,184,0.16)' : '#E2E8F0'}
                    />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: isObsidian ? '#94A3B8' : '#475569' }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: isObsidian ? '#94A3B8' : '#475569' }}
                    />
                    <Tooltip
                      contentStyle={
                        isObsidian
                          ? { backgroundColor: '#0D1426', borderColor: 'rgba(148,163,184,0.2)', color: '#F8FAFC' }
                          : undefined
                      }
                    />
                    <Area
                      type="monotone"
                      dataKey="percentage"
                      name="Độ chính xác (%)"
                      stroke="#818CF8"
                      fill={isObsidian ? 'rgba(99, 102, 241, 0.25)' : '#C7D2FE'}
                      strokeWidth={2.5}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div
              className={`lg:col-span-5 rounded-2xl border p-5 ${
                isObsidian ? 'obsidian-glass text-white' : 'border-slate-200 bg-white text-slate-900'
              }`}
            >
              <div className="mb-3 flex items-center gap-2 text-sm font-bold">
                <BarChart3 className="h-4 w-4 text-emerald-400" />
                Điểm trung bình theo Nhóm kỳ thi (%)
              </div>
              <div className="h-60 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={categoryChartData}>
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke={isObsidian ? 'rgba(148,163,184,0.16)' : '#E2E8F0'}
                    />
                    <XAxis
                      dataKey="category"
                      tick={{ fontSize: 10, fill: isObsidian ? '#94A3B8' : '#475569' }}
                    />
                    <YAxis
                      domain={[0, 100]}
                      tick={{ fontSize: 11, fill: isObsidian ? '#94A3B8' : '#475569' }}
                    />
                    <Tooltip
                      contentStyle={
                        isObsidian
                          ? { backgroundColor: '#0D1426', borderColor: 'rgba(148,163,184,0.2)', color: '#F8FAFC' }
                          : undefined
                      }
                    />
                    <Bar dataKey="avgPct" name="Trung bình (%)" fill="#6366F1" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>

          <div
            className={`overflow-hidden rounded-2xl border ${
              isObsidian ? 'obsidian-glass text-white' : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead
                  className={`border-b ${
                    isObsidian ? 'border-white/10 bg-white/[0.04] text-slate-300' : 'border-slate-200 bg-slate-50 text-slate-600'
                  }`}
                >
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
                <tbody className={`divide-y ${isObsidian ? 'divide-white/10' : 'divide-slate-100'}`}>
                  {submissions.map((sub) => (
                    <tr key={sub.submissionId} className={isObsidian ? 'hover:bg-white/[0.03]' : 'hover:bg-slate-50/70'}>
                      <td className="px-4 py-3.5">
                        <div className="font-bold">{sub.examTitle}</div>
                        <div className={`text-[11px] ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
                          {sub.category}
                        </div>
                      </td>
                      <td className="px-4 py-3.5">
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                            sub.examMode === 'real'
                              ? isObsidian
                                ? 'bg-rose-500/20 text-rose-300 ring-1 ring-rose-400/35'
                                : 'bg-rose-50 text-rose-700 ring-1 ring-rose-200'
                              : isObsidian
                              ? 'bg-indigo-500/20 text-indigo-300 ring-1 ring-indigo-400/35'
                              : 'bg-indigo-50 text-indigo-700 ring-1 ring-indigo-200'
                          }`}
                        >
                          {sub.examMode === 'real' ? 'Thi Thật' : 'Luyện Tập'}
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono font-bold">
                        {sub.score.toFixed(2)} / {sub.maxScore.toFixed(2)}
                      </td>
                      <td className="px-4 py-3.5">
                        <span className={`font-mono font-bold ${isObsidian ? 'text-indigo-300' : 'text-indigo-700'}`}>
                          {sub.percentage}%
                        </span>
                      </td>
                      <td className={`px-4 py-3.5 ${isObsidian ? 'text-slate-300' : 'text-slate-600'}`}>
                        <span className="inline-flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5" />
                          {formatDuration(sub.timeSpentSec)}
                        </span>
                      </td>
                      <td className={`px-4 py-3.5 ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
                        {new Date(sub.createdAt).toLocaleString('vi-VN')}
                      </td>
                      <td className="px-4 py-3.5 text-right space-x-3 whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setSelectedSub(sub)}
                          className={`inline-flex items-center gap-1 font-bold ${
                            isObsidian ? 'text-slate-200 hover:text-indigo-300' : 'text-slate-700 hover:text-indigo-600'
                          }`}
                        >
                          <Eye className="h-3.5 w-3.5" />
                          Xem chi tiết
                        </button>
                        <Link
                          href={`/exam/${sub.examSlug}`}
                          className={`inline-flex items-center gap-1 font-bold hover:underline ${
                            isObsidian ? 'text-indigo-300' : 'text-indigo-600'
                          }`}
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => setSelectedSub(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className={`w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl border shadow-2xl ${
              isObsidian
                ? 'border-white/15 bg-[#0D1426] text-white'
                : 'border-slate-200 bg-white text-slate-900'
            }`}
          >
            <div
              className={`flex items-start justify-between gap-3 border-b px-5 py-4 ${
                isObsidian ? 'border-white/10 bg-white/[0.03]' : 'border-slate-100 bg-slate-50'
              }`}
            >
              <div>
                <span className={`text-[11px] font-bold uppercase tracking-wider ${isObsidian ? 'text-indigo-300' : 'text-indigo-600'}`}>
                  Báo cáo kết quả · {selectedSub.examMode === 'real' ? 'Thi Thật' : 'Luyện Tập'}
                </span>
                <h2 className="mt-0.5 text-base font-extrabold">{selectedSub.examTitle}</h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedSub(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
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
                  color={selectedSub.percentage >= 80 ? '#10B981' : '#6366F1'}
                  label={`${selectedSub.score.toFixed(1)}/${selectedSub.maxScore.toFixed(1)}`}
                  isObsidian={isObsidian}
                />
                <div className="flex-1 space-y-2 text-center sm:text-left">
                  <div className="text-xl font-extrabold">
                    Đạt {selectedSub.percentage}% tổng điểm
                  </div>
                  <div className="flex flex-wrap justify-center sm:justify-start gap-2 text-xs">
                    <span className="rounded-lg bg-emerald-500/20 px-2.5 py-1 font-bold text-emerald-400">
                      Đúng {selectedSub.correctCount}/{selectedSub.totalGradable} ý
                    </span>
                    <span className={`rounded-lg px-2.5 py-1 font-semibold ${isObsidian ? 'bg-white/10 text-slate-200' : 'bg-slate-100 text-slate-600'}`}>
                      Thời gian: {formatDuration(selectedSub.timeSpentSec)}
                    </span>
                    <span className={`rounded-lg px-2.5 py-1 ${isObsidian ? 'bg-white/10 text-slate-300' : 'bg-slate-100 text-slate-600'}`}>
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
                      <div
                        key={sec.sectionId}
                        className={`flex items-center gap-3 rounded-xl border p-3 ${
                          isObsidian ? 'border-white/10 bg-white/[0.03]' : 'border-slate-200 bg-slate-50/70'
                        }`}
                      >
                        <MiniRing pct={pct} size={46} stroke={5} color={pct >= 75 ? '#10B981' : '#6366F1'} isObsidian={isObsidian} />
                        <div className="text-xs min-w-0">
                          <div className="truncate font-bold">{sec.title}</div>
                          <div className={`font-mono font-semibold ${isObsidian ? 'text-indigo-300' : 'text-indigo-700'}`}>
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
                  <h3 className={`text-xs font-extrabold uppercase tracking-wider ${isObsidian ? 'text-indigo-300' : 'text-indigo-700'}`}>
                    Đánh giá AI Writing Examiner
                  </h3>
                  {selectedSub.writingEvaluations.map((w, idx) => (
                    <div
                      key={w.questionId}
                      className={`rounded-xl border p-3 space-y-2 ${
                        isObsidian ? 'border-indigo-400/30 bg-indigo-500/10' : 'border-indigo-200 bg-indigo-50/40'
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold">Writing Task {idx + 1} ({w.wordCount} từ)</span>
                        <span className="rounded-full bg-indigo-600 px-2 py-0.5 font-mono text-[10px] font-bold text-white">
                          {w.overallScore.toFixed(2)}/{w.maxScore.toFixed(2)} · {w.bandEquivalent}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        {w.criteria.map((c) => (
                          <div
                            key={c.criterion}
                            className={`rounded p-2 ring-1 ${
                              isObsidian ? 'bg-white/[0.04] ring-white/10' : 'bg-white ring-slate-200'
                            }`}
                          >
                            <div className="flex justify-between font-bold">
                              <span className="truncate">{c.criterion}</span>
                              <span className={`font-mono ${isObsidian ? 'text-indigo-300' : 'text-indigo-700'}`}>
                                {c.score}/{c.maxScore}
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className={`no-print flex flex-wrap justify-end gap-2.5 border-t pt-3 ${isObsidian ? 'border-white/10' : 'border-slate-100'}`}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className={`inline-flex items-center gap-1.5 rounded-xl border px-4 py-2 text-xs font-extrabold ${
                    isObsidian
                      ? 'border-indigo-400/35 bg-indigo-500/15 text-indigo-200 hover:bg-indigo-500/25'
                      : 'border-indigo-200 bg-indigo-50 text-indigo-800 hover:bg-indigo-100'
                  }`}
                >
                  <Printer className="h-3.5 w-3.5" />
                  In / Xuất Phiếu Điểm PDF
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedSub(null)}
                  className={`rounded-xl border px-4 py-2 text-xs font-bold ${
                    isObsidian ? 'border-white/15 text-slate-300 hover:bg-white/10' : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  Đóng
                </button>
                <Link
                  href={`/exam/${selectedSub.examSlug}?mode=practice`}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-extrabold text-white hover:bg-indigo-500"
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
    <Suspense fallback={<div className="py-16 text-center text-sm text-slate-400">Đang tải lịch sử...</div>}>
      <HistoryPageInner />
    </Suspense>
  );
}

'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  History,
  Trophy,
  Clock,
  ArrowRight,
  LogIn,
  BarChart3,
  ShieldAlert,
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

export default function HistoryPage() {
  const { user, loading, openAuthModal } = useAuth();
  const [submissions, setSubmissions] = useState<ExamSubmission[]>([]);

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
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'submissions');
        } catch {}
      }
    );
    return () => unsub();
  }, [user]);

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
          {/* Recharts Analytics Grid */}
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

          {/* Submissions List */}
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
                      <td className="px-4 py-3.5 text-right">
                        <Link
                          href={`/exam/${sub.examSlug}`}
                          className="inline-flex items-center gap-1 font-bold text-indigo-600 hover:underline"
                        >
                          Luyện lại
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
    </div>
  );
}

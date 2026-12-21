'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ShieldCheck,
  FileJson,
  Users,
  KeyRound,
  BookOpen,
  Headphones,
  Copy,
  Check,
  RefreshCw,
  Crown,
  Lock,
  LogIn,
  Upload,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { ExamSummary, UserProfile, VipPin, VipPlanId } from '@/types/exam';

const SAMPLE_FULL_EXAM_JSON = JSON.stringify(
  {
    slug: 'de-chon-dtqg-mau-2027',
    summary: {
      slug: 'de-chon-dtqg-mau-2027',
      title: 'Đề Chọn ĐTQG Mẫu 2026–2027 (Full Exam Schema)',
      subtitle: 'Mẫu cấu trúc JSON đa phần thi hỗ trợ Listening, Lexico, Reading & Writing.',
      category: 'HSGQG (NEC)',
      level: 'C2 / NEC',
      access: 'vip',
      mode: 'full-exam',
      featured: false,
      isPublic: true,
      durationMin: 180,
      questionCount: 2,
      totalPoints: 2.0,
      tags: ['Full Exam 180p', 'NEC Sample'],
      coverTheme: 'indigo',
      hasAudio: false,
      provinceOrSource: 'Sở GD&ĐT Mẫu',
      updatedAt: new Date().toISOString(),
    },
    sections: [
      {
        id: 'sec-1',
        code: 'I',
        title: 'I. LEXICO-GRAMMAR & READING',
        pointsLabel: '2.0 points',
        parts: [
          {
            id: 'part-1',
            title: 'Part 1 — Sample Questions',
            instructions: 'Choose the best option or type the exact word.',
            pointsLabel: '2.0 pts',
            passageTitle: 'Sample Academic Excerpt',
            passageParagraphs: [
              'Epistemic humility compels researchers to test every hypothesis against counter-evidence.',
            ],
            questions: [
              {
                id: 'sq-1',
                number: 1,
                type: 'mcq',
                prompt: 'What does epistemic humility require?',
                points: 1.0,
                options: [
                  { label: 'A', text: 'Ignoring anomalous findings' },
                  { label: 'B', text: 'Testing hypotheses against counter-evidence' },
                ],
                correctAnswer: 'B',
                acceptedAnswers: ['B'],
                explanationVi: 'Dẫn chứng trực tiếp từ câu văn mẫu.',
              },
              {
                id: 'sq-2',
                number: 2,
                type: 'input',
                maxWords: 1,
                prompt: 'Fill ONE word: Epistemic ______ compels researchers to test hypotheses.',
                points: 1.0,
                correctAnswer: 'humility',
                acceptedAnswers: ['humility'],
                explanationVi: 'Từ khóa chính trong đoạn mẫu.',
              },
            ],
          },
        ],
      },
    ],
  },
  null,
  2
);

export default function AdminCmsPage() {
  const { user, isAdmin, loading, openAuthModal, getIdToken } = useAuth();

  const [tab, setTab] = useState<'exams' | 'importer' | 'audio' | 'users' | 'pins'>('exams');
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [pins, setPins] = useState<VipPin[]>([]);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Importer state
  const [jsonInput, setJsonInput] = useState(SAMPLE_FULL_EXAM_JSON);

  // Audio uploader state
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [targetExamSlug, setTargetExamSlug] = useState('de-chon-dtqg-an-giang-2026-2027-vong-2');

  // PIN generator state
  const [pinPlan, setPinPlan] = useState<Exclude<VipPlanId, 'free'>>('pro');
  const [pinCount, setPinCount] = useState(5);
  const [copiedPin, setCopiedPin] = useState<string | null>(null);

  // User search
  const [userSearch, setUserSearch] = useState('');

  const authFetch = useCallback(
    async (url: string, init?: RequestInit) => {
      const token = await getIdToken();
      return fetch(url, {
        ...init,
        headers: {
          ...(init?.headers || {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
    },
    [getIdToken]
  );

  const loadAllAdminData = useCallback(async () => {
    if (!isAdmin) return;
    setBusy(true);
    try {
      const [exRes, usRes, pnRes] = await Promise.all([
        authFetch('/api/admin/exams'),
        authFetch('/api/admin/users'),
        authFetch('/api/admin/pins'),
      ]);
      if (exRes.ok) setExams((await exRes.json()).exams || []);
      if (usRes.ok) setUsers((await usRes.json()).users || []);
      if (pnRes.ok) setPins((await pnRes.json()).pins || []);
    } finally {
      setBusy(false);
    }
  }, [isAdmin, authFetch]);

  useEffect(() => {
    if (isAdmin) {
      loadAllAdminData();
    }
  }, [isAdmin, loadAllAdminData]);

  if (!loading && !user) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-slate-200 bg-white p-8">
          <Lock className="mx-auto h-9 w-9 text-indigo-600" />
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">Khu vực Quản trị viên</h1>
          <p className="mt-2 text-xs text-slate-600">
            Vui lòng đăng nhập bằng email Quản trị viên đã xác thực để truy cập CMS.
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-bold text-white"
          >
            <LogIn className="h-4 w-4" />
            Đăng nhập Admin
          </button>
        </div>
      </div>
    );
  }

  if (!loading && user && !isAdmin) {
    return (
      <div className="mx-auto max-w-lg px-4 py-16 text-center">
        <div className="rounded-2xl border border-rose-200 bg-white p-8">
          <Lock className="mx-auto h-9 w-9 text-rose-600" />
          <h1 className="mt-3 text-xl font-extrabold text-slate-900">Không có quyền truy cập</h1>
          <p className="mt-2 text-xs text-slate-600">
            Tài khoản <strong>{user.email}</strong> không nằm trong danh sách Quản trị viên hệ thống.
          </p>
        </div>
      </div>
    );
  }

  const handleToggleExamAccess = async (exam: ExamSummary) => {
    const nextAccess = exam.access === 'vip' ? 'free' : 'vip';
    const res = await authFetch('/api/admin/exams', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: exam.slug, access: nextAccess }),
    });
    if (res.ok) {
      setStatusMsg(`Đã chuyển "${exam.title}" sang chế độ ${nextAccess.toUpperCase()}.`);
      loadAllAdminData();
    }
  };

  const handleToggleFeatured = async (exam: ExamSummary) => {
    const res = await authFetch('/api/admin/exams', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ slug: exam.slug, featured: !exam.featured }),
    });
    if (res.ok) {
      setStatusMsg(`Đã cập nhật trạng thái Ghim đầu bảng cho "${exam.title}".`);
      loadAllAdminData();
    }
  };

  const handleReseedCatalog = async () => {
    setBusy(true);
    const res = await authFetch('/api/admin/exams', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'reseed' }),
    });
    const data = await res.json();
    setStatusMsg(data.message || 'Đã đồng bộ dữ liệu mẫu.');
    await loadAllAdminData();
  };

  const handleImportJson = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMsg(null);
    try {
      const parsed = JSON.parse(jsonInput);
      setBusy(true);
      const res = await authFetch('/api/admin/exams', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ exam: parsed }),
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(`Lỗi: ${data.error}`);
      } else {
        setStatusMsg(`Đã nhập thành công đề thi "${data.summary.title}" (/exam/${data.summary.slug})!`);
        await loadAllAdminData();
      }
    } catch (err) {
      setStatusMsg(`Lỗi cú pháp JSON: ${(err as Error).message}`);
    } finally {
      setBusy(false);
    }
  };

  const handleUploadAudio = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!audioFile) return;
    setBusy(true);
    setStatusMsg(null);
    try {
      const fd = new FormData();
      fd.append('audio', audioFile);
      fd.append('examSlug', targetExamSlug);
      const res = await authFetch('/api/admin/audio', {
        method: 'POST',
        body: fd,
      });
      const data = await res.json();
      if (!res.ok) {
        setStatusMsg(`Lỗi tải Audio: ${data.error}`);
      } else {
        setStatusMsg(
          `Đã tải lên thành công ${data.audioUrl} (${(data.sizeBytes / 1048576).toFixed(2)} MB)${
            data.attachedExamSlug ? ` và gắn vào đề ${data.attachedExamSlug}` : ''
          }!`
        );
        setAudioFile(null);
        await loadAllAdminData();
      }
    } finally {
      setBusy(false);
    }
  };

  const handleChangeUserPlan = async (uid: string, plan: VipPlanId) => {
    const res = await authFetch('/api/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ uid, plan }),
    });
    if (res.ok) {
      setStatusMsg(`Đã cập nhật gói ${plan.toUpperCase()} cho học viên.`);
      loadAllAdminData();
    }
  };

  const handleGeneratePins = async () => {
    setBusy(true);
    const res = await authFetch('/api/admin/pins', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ plan: pinPlan, count: pinCount }),
    });
    if (res.ok) {
      setStatusMsg(`Đã tạo mới ${pinCount} mã PIN gói ${pinPlan.toUpperCase()}.`);
      await loadAllAdminData();
    }
    setBusy(false);
  };

  const filteredUsers = users.filter((u) =>
    `${u.email} ${u.displayName}`.toLowerCase().includes(userSearch.toLowerCase())
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-extrabold text-indigo-700">
            <ShieldCheck className="h-3.5 w-3.5" />
            LexiPeak Dual-Admin CMS ({user?.email})
          </div>
          <h1 className="mt-1.5 text-2xl font-extrabold text-slate-900">
            Trung Tâm Quản Trị Đề Thi, Audio, Học Viên & Mã PIN VIP
          </h1>
        </div>

        <button
          type="button"
          onClick={loadAllAdminData}
          disabled={busy}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
          Làm mới dữ liệu
        </button>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-3 text-xs font-bold text-indigo-900">
          {statusMsg}
        </div>
      )}

      {/* CMS Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
        {[
          { id: 'exams', label: `Kho đề Free/VIP (${exams.length})`, icon: BookOpen },
          { id: 'importer', label: 'One-Click JSON Importer', icon: FileJson },
          { id: 'audio', label: 'Upload Audio MP3', icon: Headphones },
          { id: 'users', label: `Học viên (${users.length})`, icon: Users },
          { id: 'pins', label: `Mã PIN VIP (${pins.length})`, icon: KeyRound },
        ].map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              id={`admin-tab-${item.id}`}
              onClick={() => setTab(item.id as typeof tab)}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${
                active
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              <Icon className="h-4 w-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: EXAMS FREE/VIP MANAGER */}
      {tab === 'exams' && (
        <div className="space-y-4">
          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleReseedCatalog}
              className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Đồng bộ lại 7 Đề Gốc & 12 Thẻ Từ Vựng
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-bold">Tên đề thi & Slug</th>
                  <th className="px-4 py-3 font-bold">Chế độ</th>
                  <th className="px-4 py-3 font-bold">Quyền</th>
                  <th className="px-4 py-3 font-bold">Ghim Top</th>
                  <th className="px-4 py-3 font-bold text-right">Đổi trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {exams.map((ex) => (
                  <tr key={ex.slug} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-900">{ex.title}</div>
                      <div className="font-mono text-[11px] text-slate-500">/exam/{ex.slug}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded bg-slate-100 px-2 py-0.5 font-mono font-semibold text-slate-700">
                        {ex.mode} · {ex.durationMin}p
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {ex.access === 'vip' ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 font-bold text-amber-900">
                          <Crown className="h-3 w-3" /> VIP
                        </span>
                      ) : (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                          Miễn phí
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3.5">
                      <button
                        type="button"
                        onClick={() => handleToggleFeatured(ex)}
                        className={`rounded-lg px-2.5 py-1 font-bold ${
                          ex.featured
                            ? 'bg-amber-500 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {ex.featured ? 'Đang Ghim #1' : 'Ghim'}
                      </button>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      <button
                        type="button"
                        onClick={() => handleToggleExamAccess(ex)}
                        className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 font-bold text-indigo-700 hover:bg-indigo-50"
                      >
                        Chuyển sang {ex.access === 'vip' ? 'Miễn phí' : 'VIP'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 2: ONE-CLICK JSON IMPORTER */}
      {tab === 'importer' && (
        <form onSubmit={handleImportJson} className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-extrabold text-slate-900">
                One-Click JSON Exam Importer (Standard & Full-Exam 180p)
              </h2>
              <p className="text-xs text-slate-500">
                Tự động tách metadata công khai vào <code className="font-mono">/exams/&#123;slug&#125;</code> và bảo mật đáp án/script trong <code className="font-mono">/exam_contents/&#123;slug&#125;</code>.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setJsonInput(SAMPLE_FULL_EXAM_JSON)}
              className="rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
            >
              Nạp lại JSON mẫu
            </button>
          </div>

          <textarea
            rows={16}
            value={jsonInput}
            onChange={(e) => setJsonInput(e.target.value)}
            className="w-full rounded-xl border border-slate-300 bg-slate-950 p-4 font-mono text-xs text-emerald-300 focus:border-indigo-500 focus:outline-none"
          />

          <button
            type="submit"
            disabled={busy}
            className="rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-60"
          >
            {busy ? 'Đang nhập dữ liệu...' : 'Import Đề Thi Vào Hệ Thống'}
          </button>
        </form>
      )}

      {/* TAB 3: AUDIO MP3 UPLOADER */}
      {tab === 'audio' && (
        <form onSubmit={handleUploadAudio} className="max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
          <div>
            <h2 className="text-base font-extrabold text-slate-900">
              Trình Tải Lên File Nghe MP3 (Gắn trực tiếp vào Đề Thi)
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Tải file <code className="font-mono">.mp3</code> vào thư mục <code className="font-mono">public/audio/</code> và tự động gắn đường dẫn phát cho phần Listening của đề được chọn.
            </p>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">
              Gắn vào Đề thi (tuỳ chọn)
            </label>
            <select
              value={targetExamSlug}
              onChange={(e) => setTargetExamSlug(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-xs font-semibold text-slate-900"
            >
              <option value="">-- Chỉ tải file MP3 lên, không gắn tự động --</option>
              {exams.map((ex) => (
                <option key={ex.slug} value={ex.slug}>
                  {ex.title} ({ex.slug})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-700">Chọn file MP3</label>
            <input
              type="file"
              accept="audio/mpeg,.mp3"
              onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
              className="w-full rounded-xl border border-dashed border-slate-300 bg-slate-50 p-4 text-xs"
            />
          </div>

          <button
            type="submit"
            disabled={busy || !audioFile}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-50"
          >
            <Upload className="h-4 w-4" />
            {busy ? 'Đang tải lên...' : 'Tải lên & Cập nhật Audio'}
          </button>
        </form>
      )}

      {/* TAB 4: USERS PLAN MANAGER */}
      {tab === 'users' && (
        <div className="space-y-4">
          <input
            type="text"
            value={userSearch}
            onChange={(e) => setUserSearch(e.target.value)}
            placeholder="Tìm học viên theo email hoặc tên..."
            className="w-full max-w-md rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-medium"
          />

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-bold">Học viên</th>
                  <th className="px-4 py-3 font-bold">Gói hiện tại</th>
                  <th className="px-4 py-3 font-bold">Hết hạn</th>
                  <th className="px-4 py-3 font-bold text-right">Cấp / Đổi gói VIP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredUsers.map((u) => (
                  <tr key={u.uid} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3.5">
                      <div className="font-bold text-slate-900">{u.displayName}</div>
                      <div className="text-[11px] text-slate-500">{u.email}</div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-extrabold uppercase text-indigo-700">
                        {u.plan}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-slate-500">
                      {u.planExpiresAt
                        ? new Date(u.planExpiresAt).toLocaleDateString('vi-VN')
                        : '—'}
                    </td>
                    <td className="px-4 py-3.5 text-right space-x-1.5">
                      {(['free', 'sprint', 'pro', 'elite'] as VipPlanId[]).map((pid) => (
                        <button
                          key={pid}
                          type="button"
                          onClick={() => handleChangeUserPlan(u.uid, pid)}
                          className={`rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                            u.plan === pid
                              ? 'bg-indigo-600 text-white'
                              : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                          }`}
                        >
                          {pid.toUpperCase()}
                        </button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 5: VIP PIN GENERATOR */}
      {tab === 'pins' && (
        <div className="space-y-5">
          <div className="flex flex-wrap items-end gap-3 rounded-2xl border border-slate-200 bg-white p-5">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Loại gói VIP</label>
              <select
                value={pinPlan}
                onChange={(e) => setPinPlan(e.target.value as Exclude<VipPlanId, 'free'>)}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900"
              >
                <option value="sprint">VIP Sprint — 30 Ngày (59.000đ)</option>
                <option value="pro">VIP Pro — 90 Ngày (149.000đ)</option>
                <option value="elite">VIP Elite HSGQG — 365 Ngày (399.000đ)</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-700">Số lượng tạo</label>
              <select
                value={pinCount}
                onChange={(e) => setPinCount(Number(e.target.value))}
                className="rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-slate-900"
              >
                <option value={1}>1 mã PIN</option>
                <option value={5}>5 mã PIN</option>
                <option value={10}>10 mã PIN</option>
              </select>
            </div>

            <button
              type="button"
              id="admin-generate-pins-btn"
              onClick={handleGeneratePins}
              disabled={busy}
              className="rounded-xl bg-indigo-600 px-5 py-2 text-xs font-extrabold text-white hover:bg-indigo-700"
            >
              + Tạo Mã PIN Mới
            </button>
          </div>

          <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <tr>
                  <th className="px-4 py-3 font-bold">Mã PIN</th>
                  <th className="px-4 py-3 font-bold">Gói & Thời hạn</th>
                  <th className="px-4 py-3 font-bold">Trạng thái</th>
                  <th className="px-4 py-3 font-bold">Người dùng kích hoạt</th>
                  <th className="px-4 py-3 font-bold text-right">Sao chép</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {pins.map((p) => (
                  <tr key={p.code} className="hover:bg-slate-50/70">
                    <td className="px-4 py-3 font-mono font-extrabold text-slate-900">{p.code}</td>
                    <td className="px-4 py-3 font-semibold text-indigo-700">
                      {p.plan.toUpperCase()} ({p.durationDays} ngày)
                    </td>
                    <td className="px-4 py-3">
                      {p.status === 'active' ? (
                        <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 font-bold text-emerald-800">
                          Chưa dùng
                        </span>
                      ) : (
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold text-slate-500">
                          Đã nạp
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-slate-500">{p.redeemedEmail || '—'}</td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={async () => {
                          await navigator.clipboard.writeText(p.code);
                          setCopiedPin(p.code);
                          setTimeout(() => setCopiedPin(null), 1500);
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 font-bold text-slate-700 hover:bg-slate-200"
                      >
                        {copiedPin === p.code ? (
                          <>
                            <Check className="h-3.5 w-3.5 text-emerald-600" /> Đã chép
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5" /> Copy
                          </>
                        )}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

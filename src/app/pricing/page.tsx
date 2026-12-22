'use client';

import React, { useState } from 'react';
import {
  Crown,
  Check,
  Sparkles,
  QrCode,
  KeyRound,
  Copy,
  ShieldCheck,
  Target,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  GOAL_TRACKS,
  GoalTrackId,
  PLAN_COMPARISON_MATRIX,
  VCB_BANK_INFO,
  VIP_PLANS,
  buildVietcombankQrUrl,
} from '@/lib/vip-plans';
import { VipPlanId } from '@/types/exam';

export default function PricingPage() {
  const { user, profile, signInWithGoogle, getIdToken, refreshProfileFromServer } = useAuth();

  const [selectedGoal, setSelectedGoal] = useState<GoalTrackId>('hsgqg');
  const [checkoutPlan, setCheckoutPlan] = useState<Exclude<VipPlanId, 'free'>>('elite');
  const [checkoutTab, setCheckoutTab] = useState<'vietqr' | 'pin'>('vietqr');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [pinCode, setPinCode] = useState('');
  const [pinBusy, setPinBusy] = useState(false);
  const [pinErr, setPinErr] = useState<string | null>(null);
  const [pinOk, setPinOk] = useState<string | null>(null);

  const activeGoalObj = GOAL_TRACKS.find((g) => g.id === selectedGoal) || GOAL_TRACKS[2];
  const userEmail = user?.email || profile?.email || 'hocvien@email.com';
  const { qrUrl, amount, transferNote, plan: activeCheckoutPlan } = buildVietcombankQrUrl(
    checkoutPlan,
    userEmail
  );

  const copyValue = async (key: string, val: string) => {
    try {
      await navigator.clipboard.writeText(val);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(null), 1800);
    } catch {}
  };

  const handleGoalClick = (gId: GoalTrackId) => {
    setSelectedGoal(gId);
    const found = GOAL_TRACKS.find((g) => g.id === gId);
    if (found) {
      setCheckoutPlan(found.recommendedPlan);
    }
  };

  const handleRedeemPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setPinErr(null);
    setPinOk(null);
    if (!pinCode.trim()) {
      setPinErr('Vui lòng nhập mã PIN VIP.');
      return;
    }

    setPinBusy(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
        if (!currentUser) {
          setPinErr('Vui lòng đăng nhập Google trước khi kích hoạt mã PIN.');
          setPinBusy(false);
          return;
        }
      }

      const token = await getIdToken();
      const res = await fetch('/api/vip/redeem', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({ code: pinCode.trim().toUpperCase() }),
      });

      const data = await res.json();
      if (!res.ok) {
        setPinErr(data.error || 'Mã PIN không hợp lệ hoặc đã sử dụng.');
      } else {
        setPinOk(
          `Đã kích hoạt thành công ${data.planLabel}! Hạn dùng tới ${new Date(
            data.planExpiresAt
          ).toLocaleDateString('vi-VN')}.`
        );
        setPinCode('');
        await refreshProfileFromServer();
      }
    } catch (err) {
      setPinErr((err as Error)?.message || 'Lỗi kết nối máy chủ.');
    } finally {
      setPinBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 space-y-10">
      {/* Header */}
      <div className="text-center max-w-3xl mx-auto space-y-3">
        <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3.5 py-1 text-xs font-extrabold text-amber-900">
          <Crown className="h-3.5 w-3.5 text-amber-600" />
          BẢNG GIÁ VIP LEXIPEAK PRACTICE STUDIO
        </div>
        <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
          Đầu Tư Học Thuật Thông Minh Cho Mục Tiêu Đỉnh Cao
        </h1>
        <p className="text-sm text-slate-600">
          Mở khóa toàn bộ Đề Chọn ĐTQG 180 phút (An Giang 2026–2027 Vòng 2 + các tỉnh), Audio kèm Full Script song ngữ và AI Writing Examiner chấm 4 tiêu chí.
        </p>
      </div>

      {/* Interactive Compatibility Selector */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xs space-y-4">
        <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-indigo-600">
          <Target className="h-4 w-4" />
          Chọn mục tiêu thi của bạn để gợi ý gói phù hợp nhất
        </div>

        <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {GOAL_TRACKS.map((track) => {
            const active = track.id === selectedGoal;
            return (
              <button
                key={track.id}
                type="button"
                id={`goal-selector-${track.id}`}
                onClick={() => handleGoalClick(track.id)}
                className={`rounded-xl border-2 p-4 text-left transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/60 ring-2 ring-indigo-600/15'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="text-sm font-extrabold text-slate-900">{track.label}</div>
                <p className="mt-1 text-xs text-slate-600">{track.subtitle}</p>
              </button>
            );
          })}
        </div>

        <div className="flex items-start gap-2.5 rounded-xl bg-indigo-50/80 p-3.5 text-xs text-indigo-950 ring-1 ring-indigo-200">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-indigo-600" />
          <p className="font-medium leading-relaxed">{activeGoalObj.reasonVi}</p>
        </div>
      </section>

      {/* 4 Detailed VIP Plan Cards */}
      <section className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4 items-stretch">
        {VIP_PLANS.map((p) => {
          const isGoalMatch = activeGoalObj.recommendedPlan === p.id;
          const isCurrentPlan = (profile?.plan || 'free') === p.id;
          const isProCard = p.id === 'pro';

          const cardInner = (
            <div
              className={`relative flex h-full flex-col justify-between rounded-2xl bg-white p-5 shadow-2xs transition ${
                isProCard
                  ? 'border border-transparent'
                  : isGoalMatch
                  ? 'border-2 border-indigo-600 ring-4 ring-indigo-600/10'
                  : p.highlight
                  ? 'border-2 border-amber-400'
                  : 'border-2 border-slate-200'
              }`}
            >
              <div>
                <div className="flex flex-wrap items-center justify-between gap-1.5 min-h-[24px]">
                  {p.badgeText ? (
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[10px] font-extrabold uppercase ${
                        p.id === 'pro'
                          ? 'bg-indigo-600 text-white'
                          : p.id === 'elite'
                          ? 'bg-amber-500 text-white'
                          : 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {p.badgeText}
                    </span>
                  ) : (
                    <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[10px] font-extrabold text-emerald-700">
                      MIỄN PHÍ
                    </span>
                  )}

                  {p.savingsBadge && (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                      {p.savingsBadge}
                    </span>
                  )}
                </div>

                {isGoalMatch && (
                  <div className="mt-2 inline-block rounded-md bg-indigo-50 px-2 py-0.5 text-[11px] font-bold text-indigo-700">
                    ★ Khuyên dùng cho {activeGoalObj.label}
                  </div>
                )}

                <h2 className="mt-2 text-lg font-extrabold text-slate-900">{p.name}</h2>
                <div className="mt-2 flex items-baseline gap-1.5">
                  <span className="text-2xl font-extrabold text-slate-900">{p.priceDisplay}</span>
                  <span className="text-xs font-medium text-slate-500">/ {p.periodLabel}</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{p.tagline}</p>

                <ul className="mt-4 space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-700">
                  {p.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2">
                      <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-6 pt-2">
                {p.id === 'free' ? (
                  <div className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 text-center text-xs font-bold text-slate-600">
                    {isCurrentPlan ? 'Đang sử dụng' : 'Mặc định khi tạo tài khoản'}
                  </div>
                ) : (
                  <button
                    type="button"
                    id={`pricing-select-${p.id}`}
                    onClick={() => {
                      setCheckoutPlan(p.id as Exclude<VipPlanId, 'free'>);
                      setCheckoutTab('vietqr');
                      document
                        .getElementById('vietqr-checkout-section')
                        ?.scrollIntoView({ behavior: 'smooth' });
                    }}
                    className={`w-full rounded-xl py-2.5 text-xs font-extrabold transition ${
                      checkoutPlan === p.id
                        ? 'bg-indigo-600 text-white shadow-xs hover:bg-indigo-700'
                        : 'bg-slate-900 text-white hover:bg-slate-800'
                    }`}
                  >
                    {isCurrentPlan ? 'Gia hạn thêm qua VietQR' : `Chọn ${p.shortLabel} · Tạo mã QR`}
                  </button>
                )}
              </div>
            </div>
          );

          return isProCard ? (
            <div
              key={p.id}
              id="pricing-pro-luminous-card"
              className="luminous-pro-border rounded-2xl shadow-lg shadow-indigo-500/10"
            >
              {cardInner}
            </div>
          ) : (
            <React.Fragment key={p.id}>{cardInner}</React.Fragment>
          );
        })}
      </section>

      {/* Real Vietcombank Dynamic VietQR Checkout + Adjacent VIP PIN Tab */}
      <section
        id="vietqr-checkout-section"
        className="rounded-2xl border-2 border-indigo-200 bg-white p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-xl font-extrabold text-slate-900">
              Thanh Toán VietQR Vietcombank & Kích Hoạt Mã PIN VIP
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Mã QR tự động cập nhật chính xác số tiền và nội dung chuyển khoản theo gói bạn chọn.
            </p>
          </div>

          <div className="flex rounded-xl bg-slate-100 p-1">
            <button
              type="button"
              id="pricing-tab-vietqr"
              onClick={() => setCheckoutTab('vietqr')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                checkoutTab === 'vietqr'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <QrCode className="h-4 w-4" />
              Mã VietQR Tự Động
            </button>
            <button
              type="button"
              id="pricing-tab-pin"
              onClick={() => setCheckoutTab('pin')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-4 py-2 text-xs font-bold transition ${
                checkoutTab === 'pin'
                  ? 'bg-white text-indigo-700 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <KeyRound className="h-4 w-4" />
              Nhập mã PIN VIP
            </button>
          </div>
        </div>

        {/* Plan Switcher inside Checkout */}
        <div className="flex flex-wrap gap-2">
          {(['sprint', 'pro', 'elite'] as const).map((pid) => {
            const pObj = VIP_PLANS.find((x) => x.id === pid)!;
            const active = checkoutPlan === pid;
            return (
              <button
                key={pid}
                type="button"
                onClick={() => setCheckoutPlan(pid)}
                className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                  active
                    ? 'bg-indigo-600 text-white'
                    : 'border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                }`}
              >
                {pObj.name} — {pObj.priceDisplay}
              </button>
            );
          })}
        </div>

        {checkoutTab === 'vietqr' ? (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-12 items-center">
            <div className="md:col-span-5 flex flex-col items-center rounded-2xl border border-slate-200 bg-slate-50 p-5">
              <div className="relative overflow-hidden rounded-xl bg-white p-2 shadow-sm ring-1 ring-indigo-100">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  id="pricing-dynamic-vietqr-img"
                  src={qrUrl}
                  alt={`Vietcombank VietQR ${activeCheckoutPlan.name}`}
                  className="h-64 w-auto rounded-lg"
                />
                <div className="qr-scan-line" aria-hidden="true" />
              </div>
              <span className="mt-2.5 text-xs font-semibold text-slate-600">
                Quét mã bằng ứng dụng Ngân hàng bất kỳ (Napas 24/7)
              </span>
            </div>

            <div className="md:col-span-7 space-y-3">
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
                <div className="text-xs text-slate-500">Ngân hàng & Chủ tài khoản</div>
                <div className="mt-0.5 text-sm font-extrabold text-slate-900">
                  {VCB_BANK_INFO.bankName}
                </div>
                <div className="mt-0.5 font-mono text-sm font-bold text-indigo-700">
                  {VCB_BANK_INFO.accountName}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                <div>
                  <div className="text-xs text-slate-500">Số tài khoản Vietcombank</div>
                  <div className="font-mono text-base font-extrabold text-slate-900">
                    {VCB_BANK_INFO.accountNumber}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('acc', VCB_BANK_INFO.accountNumber)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                >
                  {copiedKey === 'acc' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" /> Đã sao chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Sao chép STK
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 px-4 py-3">
                <div>
                  <div className="text-xs text-slate-500">
                    Số tiền ({activeCheckoutPlan.name})
                  </div>
                  <div className="font-mono text-base font-extrabold text-indigo-700">
                    {amount.toLocaleString('vi-VN')} VNĐ
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('amt', String(amount))}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-200"
                >
                  {copiedKey === 'amt' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" /> Đã sao chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Sao chép tiền
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-3 rounded-xl border border-indigo-200 bg-indigo-50/50 px-4 py-3">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-indigo-700">
                    Nội dung chuyển khoản
                  </div>
                  <div className="truncate font-mono text-sm font-extrabold text-slate-900">
                    {transferNote}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyValue('note', transferNote)}
                  className="shrink-0 inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700"
                >
                  {copiedKey === 'note' ? (
                    <>
                      <Check className="h-3.5 w-3.5" /> Đã sao chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" /> Sao chép ND
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center gap-2 text-xs text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>
                  Hỗ trợ nâng cấp trực tiếp qua email đăng nhập hoặc cấp mã PIN VIP kích hoạt ngay lập tức.
                </span>
              </div>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRedeemPin} className="max-w-lg space-y-4 rounded-xl border border-slate-200 bg-slate-50 p-5">
            <div>
              <label htmlFor="pricing-pin-input" className="block text-sm font-bold text-slate-900">
                Kích hoạt nhanh bằng mã PIN VIP
              </label>
              <p className="mt-1 text-xs text-slate-500">
                Nhập mã PIN (30 ngày / 90 ngày / 365 ngày) để mở khóa toàn bộ kho đề VIP tức thì.
              </p>
              <input
                id="pricing-pin-input"
                type="text"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.toUpperCase())}
                placeholder="LP-ELITE-XXXXXX"
                className="mt-3 w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 font-mono text-sm font-bold uppercase tracking-wider text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            {pinErr && (
              <div className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-semibold text-rose-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{pinErr}</span>
              </div>
            )}

            {pinOk && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{pinOk}</span>
              </div>
            )}

            <button
              type="submit"
              disabled={pinBusy}
              className="rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-extrabold text-white hover:bg-indigo-700 disabled:opacity-60"
            >
              {pinBusy ? 'Đang kích hoạt...' : 'Xác nhận kích hoạt PIN'}
            </button>
          </form>
        )}
      </section>

      {/* Full Feature Comparison Matrix Table */}
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-lg font-extrabold text-slate-900">
            Bảng So Sánh Chi Tiết Quyền Lợi 4 Gói Học Viên
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
              <tr>
                <th className="px-5 py-3.5 font-extrabold">Tính năng & Tài nguyên</th>
                <th className="px-4 py-3.5 font-extrabold">Starter Free (0đ)</th>
                <th className="px-4 py-3.5 font-extrabold">VIP Sprint (59k)</th>
                <th className="px-4 py-3.5 font-extrabold text-indigo-700">VIP Pro (149k)</th>
                <th className="px-4 py-3.5 font-extrabold text-amber-700">VIP Elite (399k)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PLAN_COMPARISON_MATRIX.map((row) => (
                <tr key={row.feature} className="hover:bg-slate-50/70">
                  <td className="px-5 py-3.5 font-semibold text-slate-900">{row.feature}</td>
                  <td className="px-4 py-3.5 text-slate-600">{row.free}</td>
                  <td className="px-4 py-3.5 font-medium text-slate-800">{row.sprint}</td>
                  <td className="px-4 py-3.5 font-bold text-indigo-700">{row.pro}</td>
                  <td className="px-4 py-3.5 font-bold text-amber-800">{row.elite}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

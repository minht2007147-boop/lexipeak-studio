'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Crown,
  QrCode,
  KeyRound,
  Copy,
  Check,
  CheckCircle2,
  AlertCircle,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { VCB_BANK_INFO, VIP_PLANS, buildVietcombankQrUrl } from '@/lib/vip-plans';
import { VipPlanId } from '@/types/exam';

export function VipCheckoutModal() {
  const {
    user,
    profile,
    vipModalOpen,
    vipModalDefaultPlan,
    vipModalDefaultTab,
    closeVipModal,
    signInWithGoogle,
    getIdToken,
    refreshProfileFromServer,
  } = useAuth();

  const [selectedPlan, setSelectedPlan] = useState<Exclude<VipPlanId, 'free'>>('pro');
  const [activeTab, setActiveTab] = useState<'vietqr' | 'pin'>('vietqr');
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const [pinCode, setPinCode] = useState('');
  const [redeemBusy, setRedeemBusy] = useState(false);
  const [redeemError, setRedeemError] = useState<string | null>(null);
  const [redeemSuccess, setRedeemSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (vipModalOpen) {
      setSelectedPlan(vipModalDefaultPlan);
      setActiveTab(vipModalDefaultTab);
      setRedeemError(null);
      setRedeemSuccess(null);
    }
  }, [vipModalOpen, vipModalDefaultPlan, vipModalDefaultTab]);

  if (!vipModalOpen) return null;

  const userEmail = user?.email || profile?.email || 'hocvien@email.com';
  const { qrUrl, amount, transferNote, plan } = buildVietcombankQrUrl(selectedPlan, userEmail);
  const paidPlans = VIP_PLANS.filter((p) => p.id !== 'free') as (typeof VIP_PLANS)[number][];

  const handleCopy = async (label: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedField(label);
      setTimeout(() => setCopiedField(null), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleRedeemPin = async (e: React.FormEvent) => {
    e.preventDefault();
    setRedeemError(null);
    setRedeemSuccess(null);

    if (!pinCode.trim()) {
      setRedeemError('Vui lòng nhập mã PIN VIP được cấp.');
      return;
    }

    setRedeemBusy(true);
    try {
      let currentUser = user;
      if (!currentUser) {
        currentUser = await signInWithGoogle();
        if (!currentUser) {
          setRedeemError('Vui lòng đăng nhập Google trước khi kích hoạt mã PIN VIP.');
          setRedeemBusy(false);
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
        setRedeemError(data.error || 'Mã PIN không hợp lệ hoặc đã được sử dụng.');
      } else {
        setRedeemSuccess(
          `Kích hoạt thành công gói ${data.planLabel}! Hạn VIP tới ${new Date(
            data.planExpiresAt
          ).toLocaleDateString('vi-VN')}.`
        );
        setPinCode('');
        await refreshProfileFromServer();
      }
    } catch (err) {
      setRedeemError((err as Error)?.message || 'Không thể kết nối máy chủ kích hoạt PIN.');
    } finally {
      setRedeemBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center overflow-y-auto bg-slate-900/55 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="vip-checkout-modal-title"
    >
      <div className="relative my-auto w-full max-w-2xl rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-2xl">
        <button
          type="button"
          id="vip-modal-close"
          onClick={closeVipModal}
          className="absolute right-4 top-4 rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-600"
          aria-label="Đóng"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="flex items-center gap-2 text-amber-600">
          <Crown className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wider">
            Nâng cấp tài khoản VIP LexiPeak
          </span>
        </div>
        <h2 id="vip-checkout-modal-title" className="mt-1 text-xl font-bold text-slate-900">
          Mở khóa Đề Chọn ĐTQG 180 Phút, Audio Song Ngữ & AI Examiner
        </h2>

        {/* Plan Selector Pills */}
        <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
          {paidPlans.map((p) => {
            const pId = p.id as Exclude<VipPlanId, 'free'>;
            const active = selectedPlan === pId;
            return (
              <button
                key={p.id}
                type="button"
                id={`vip-modal-select-${p.id}`}
                onClick={() => setSelectedPlan(pId)}
                className={`relative rounded-xl border p-3 text-left transition ${
                  active
                    ? 'border-indigo-600 bg-indigo-50/70 ring-2 ring-indigo-600/20'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                {p.savingsBadge && (
                  <span className="mb-1 inline-block rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                    {p.savingsBadge}
                  </span>
                )}
                <div className="text-xs font-bold text-slate-900">{p.name}</div>
                <div className="mt-0.5 text-base font-extrabold text-indigo-700">
                  {p.priceDisplay}
                </div>
                <div className="text-[11px] text-slate-500">{p.periodLabel}</div>
              </button>
            );
          })}
        </div>

        {/* Adjacent VietQR vs PIN Tabs */}
        <div className="mt-5 flex rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            id="vip-tab-vietqr"
            onClick={() => setActiveTab('vietqr')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
              activeTab === 'vietqr'
                ? 'bg-white text-indigo-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <QrCode className="h-4 w-4" />
            Chuyển khoản VietQR (Vietcombank)
          </button>
          <button
            type="button"
            id="vip-tab-pin"
            onClick={() => setActiveTab('pin')}
            className={`flex flex-1 items-center justify-center gap-2 rounded-lg py-2 text-xs font-semibold transition ${
              activeTab === 'pin'
                ? 'bg-white text-indigo-700 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <KeyRound className="h-4 w-4" />
            Nhập mã PIN VIP
          </button>
        </div>

        {activeTab === 'vietqr' ? (
          <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-12 items-center">
            <div className="sm:col-span-5 flex flex-col items-center rounded-xl border border-slate-200 bg-slate-50 p-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={qrUrl}
                alt={`Mã VietQR Vietcombank cho gói ${plan.name}`}
                className="h-56 w-auto rounded-lg bg-white object-contain p-1 shadow-xs"
              />
              <span className="mt-2 text-[11px] font-medium text-slate-500">
                Quét bằng App Ngân hàng / MoMo bất kỳ
              </span>
            </div>

            <div className="sm:col-span-7 space-y-2.5">
              <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                <div className="text-[11px] font-medium text-slate-500">Ngân hàng thụ hưởng</div>
                <div className="text-sm font-bold text-slate-900">{VCB_BANK_INFO.shortBankName}</div>
                <div className="mt-0.5 text-xs font-semibold text-slate-700">
                  Chủ TK: {VCB_BANK_INFO.accountName}
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <div>
                  <div className="text-[11px] text-slate-500">Số tài khoản</div>
                  <div className="font-mono text-sm font-bold text-slate-900">
                    {VCB_BANK_INFO.accountNumber}
                  </div>
                </div>
                <button
                  type="button"
                  id="copy-vcb-account-btn"
                  onClick={() => handleCopy('account', VCB_BANK_INFO.accountNumber)}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  {copiedField === 'account' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Đã chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Sao chép
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5">
                <div>
                  <div className="text-[11px] text-slate-500">Số tiền thanh toán ({plan.name})</div>
                  <div className="font-mono text-sm font-bold text-indigo-700">
                    {amount.toLocaleString('vi-VN')}đ
                  </div>
                </div>
                <button
                  type="button"
                  id="copy-vcb-amount-btn"
                  onClick={() => handleCopy('amount', String(amount))}
                  className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                >
                  {copiedField === 'amount' ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      Đã chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Sao chép
                    </>
                  )}
                </button>
              </div>

              <div className="flex items-center justify-between gap-2 rounded-xl border border-indigo-200 bg-indigo-50/50 px-3 py-2.5">
                <div className="min-w-0">
                  <div className="text-[11px] font-medium text-indigo-700">
                    Nội dung chuyển khoản tự động
                  </div>
                  <div className="truncate font-mono text-xs font-bold text-slate-900">
                    {transferNote}
                  </div>
                </div>
                <button
                  type="button"
                  id="copy-vcb-note-btn"
                  onClick={() => handleCopy('note', transferNote)}
                  className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-700"
                >
                  {copiedField === 'note' ? (
                    <>
                      <Check className="h-3.5 w-3.5" />
                      Đã chép
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Sao chép
                    </>
                  )}
                </button>
              </div>

              <p className="flex items-center gap-1.5 text-[11px] text-slate-500">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                Sau khi chuyển khoản, Admin nâng cấp trực tiếp qua email hoặc gửi mã PIN kích hoạt tức thì tại tab bên cạnh.
              </p>
            </div>
          </div>
        ) : (
          <form onSubmit={handleRedeemPin} className="mt-4 space-y-4 rounded-xl border border-slate-200 bg-slate-50/60 p-4">
            <div>
              <label htmlFor="vip-pin-input" className="block text-xs font-bold text-slate-800">
                Nhập mã PIN kích hoạt VIP (30 ngày / 90 ngày / 365 ngày)
              </label>
              <p className="mt-0.5 text-xs text-slate-500">
                Mã PIN có định dạng ví dụ: <code className="rounded bg-white px-1.5 py-0.5 font-mono text-indigo-700">LP-PRO-8X92K4</code>
              </p>
              <input
                id="vip-pin-input"
                type="text"
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value.toUpperCase())}
                placeholder="LP-ELITE-XXXXXX"
                className="mt-2 w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm font-bold uppercase tracking-wider text-slate-900 focus:border-indigo-600 focus:outline-none"
              />
            </div>

            {redeemError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700 ring-1 ring-rose-200"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{redeemError}</span>
              </div>
            )}

            {redeemSuccess && (
              <div className="flex items-center gap-2 rounded-xl bg-emerald-50 p-3 text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>{redeemSuccess}</span>
              </div>
            )}

            <button
              type="submit"
              id="vip-pin-submit-btn"
              disabled={redeemBusy}
              className="w-full rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-700 disabled:opacity-60"
            >
              {redeemBusy ? 'Đang kiểm tra & kích hoạt...' : 'Kích hoạt VIP ngay'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  Crown,
  Flame,
  Sparkles,
  Trophy,
  X,
  ArrowRight,
  ShieldCheck,
  Target,
  Swords,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { getAcademicRank, StudyRewardsState } from '@/lib/study-rewards';

export function SovereignPassModal({
  open,
  onClose,
  rewards,
  avgAccuracy = 0,
}: {
  open: boolean;
  onClose: () => void;
  rewards: StudyRewardsState;
  avgAccuracy?: number;
}) {
  const { user, profile, isVip, isAdmin } = useAuth();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  if (!open) return null;

  const rank = getAcademicRank(rewards.points);
  const planTier =
    profile?.plan === 'elite'
      ? 'VIP ELITE'
      : profile?.plan === 'pro'
      ? 'VIP PRO'
      : profile?.plan === 'sprint'
      ? 'VIP SPRINT'
      : isAdmin
      ? 'SOVEREIGN ADMIN'
      : 'STARTER FREE';

  const handleMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 14,
      ry: (px - 0.5) * 18,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  return (
    <div
      id="sovereign-pass-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-md space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between text-white">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-widest text-amber-300">
            <Crown className="h-4 w-4" />
            Thẻ Học Viên Danh Dự
          </div>
          <button
            type="button"
            id="close-sovereign-pass-btn"
            onClick={onClose}
            className="rounded-lg bg-white/10 p-1.5 text-slate-300 transition hover:bg-white/20 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 3D Tilting Metallic-Glass Holographic Sovereign Pass */}
        <div
          style={{ perspective: '1100px' }}
          onMouseMove={handleMove}
          onMouseLeave={resetTilt}
        >
          <div
            id="sovereign-pass-3d-card"
            style={{
              transform: `rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
              transition: 'transform 0.16s ease-out',
              transformStyle: 'preserve-3d',
            }}
            className="relative overflow-hidden rounded-3xl border border-amber-400/40 bg-gradient-to-br from-[#0F172A] via-[#131C33] to-[#080C17] p-6 text-white shadow-2xl shadow-indigo-950/80"
          >
            {/* Cursor-following holographic rainbow sheen */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-60 mix-blend-screen transition-opacity duration-200"
              style={{
                background: `radial-gradient(360px circle at ${tilt.gx}% ${tilt.gy}%, rgba(251,191,36,0.34), rgba(129,140,248,0.26) 38%, rgba(52,211,153,0.18) 65%, transparent 82%)`,
              }}
            />

            {/* Subtle metallic foil grid */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 opacity-[0.07]"
              style={{
                backgroundImage:
                  'linear-gradient(125deg, transparent 42%, rgba(255,255,255,0.65) 50%, transparent 58%)',
              }}
            />

            <div className="relative z-10 space-y-5">
              {/* Top Row */}
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 font-mono text-sm font-extrabold text-white shadow-lg shadow-indigo-600/40 ring-1 ring-white/25">
                    LP
                  </div>
                  <div>
                    <div className="font-mono text-[10px] font-extrabold uppercase tracking-[0.2em] text-amber-300">
                      LEXIPEAK SOVEREIGN PASS
                    </div>
                    <div className="text-xs font-semibold text-slate-300">
                      Academic Practice Studio
                    </div>
                  </div>
                </div>

                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-[10px] font-extrabold tracking-wider ${
                    isVip || isAdmin
                      ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                      : 'border border-slate-600 bg-slate-800/90 text-slate-200'
                  }`}
                >
                  <Crown className="h-3 w-3" />
                  {planTier}
                </span>
              </div>

              {/* Member Identity */}
              <div className="rounded-2xl border border-white/10 bg-white/[0.04] p-4 backdrop-blur-sm">
                <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Học viên sở hữu
                </div>
                <div className="mt-1 truncate text-lg font-extrabold text-white">
                  {user?.displayName || profile?.displayName || 'Học viên LexiPeak'}
                </div>
                <div className="truncate font-mono text-xs text-slate-400">
                  {user?.email || 'Chế độ khách · Đăng nhập để đồng bộ'}
                </div>
              </div>

              {/* 3 Live Metric Chips */}
              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-xl border border-amber-400/25 bg-amber-500/10 p-2.5">
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-300">
                    <Flame className="h-3 w-3 fill-amber-400 text-amber-400" />
                    Streak
                  </div>
                  <div className="mt-0.5 font-mono text-base font-extrabold text-white">
                    {rewards.streakDays} ngày
                  </div>
                </div>

                <div className="rounded-xl border border-indigo-400/25 bg-indigo-500/10 p-2.5">
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-indigo-300">
                    <Sparkles className="h-3 w-3" />
                    LexiPoints
                  </div>
                  <div className="mt-0.5 font-mono text-base font-extrabold text-white">
                    {rewards.points.toLocaleString('en-US')}
                  </div>
                </div>

                <div className="rounded-xl border border-emerald-400/25 bg-emerald-500/10 p-2.5">
                  <div className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-300">
                    <Target className="h-3 w-3" />
                    Chính xác
                  </div>
                  <div className="mt-0.5 font-mono text-base font-extrabold text-white">
                    {avgAccuracy}%
                  </div>
                </div>
              </div>

              {/* Academic Rank Progress */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <span className="inline-flex items-center gap-1.5 font-extrabold text-amber-300">
                    <Trophy className="h-3.5 w-3.5" />
                    {rank.title}
                  </span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {rank.nextRankTitle
                      ? `→ ${rank.nextRankTitle} (${rank.nextRankPoints} LP)`
                      : 'Hạng Tối Đa ★'}
                  </span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-white/10">
                  <div
                    style={{ width: `${rank.progressPct}%` }}
                    className="h-full rounded-full bg-gradient-to-r from-indigo-400 via-amber-400 to-emerald-400"
                  />
                </div>
              </div>

              {/* Verified Footer */}
              <div className="flex items-center justify-between border-t border-white/10 pt-3 font-mono text-[10px] text-slate-400">
                <span className="inline-flex items-center gap-1 text-emerald-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  VERIFIED MEMBER
                </span>
                <span>EDITION 2026–2027</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-2 gap-2.5">
          <Link
            href="/arena"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-indigo-400/30 bg-indigo-500/15 px-4 py-2.5 text-xs font-extrabold text-indigo-200 transition hover:bg-indigo-500/25"
          >
            <Swords className="h-3.5 w-3.5" />
            Vào Đấu Trường
          </Link>
          <Link
            href="/pricing"
            onClick={onClose}
            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-4 py-2.5 text-xs font-extrabold text-slate-950 shadow-md transition hover:brightness-105"
          >
            {isVip ? 'Quản lý gói VIP' : 'Nâng cấp VIP'}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Crown,
  LogIn,
  LogOut,
  Menu,
  X,
  ArrowRight,
  Flame,
  Sparkles,
  CheckCircle2,
  Circle,
  Trophy,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import {
  getAcademicRank,
  getDefaultRewards,
  loadStudyRewards,
  REWARDS_EVENT,
  StudyRewardsState,
} from '@/lib/study-rewards';

const MARQUEE_ITEMS = [
  '🔥 Mới: Đề Chọn ĐTQG An Giang 2026–2027 Vòng 2 (Audio 29:33 + Script bấm-là-nghe)',
  '✨ IELTS Academic Reading Passage 3 chuẩn phòng máy (Matching Headings & Radio Matrix)',
  '🎯 AI Giám Khảo chấm Writing 4 tiêu chí kèm bài mẫu Band 8.5+',
  '🎧 Không gian học WebAudio & Lưu từ vựng SRS C1–C2 chỉ 1 chạm',
];

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, isVip, isAdmin, openAuthModal, openVipModal, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [rewards, setRewards] = useState<StudyRewardsState>(getDefaultRewards);
  const [rankOpen, setRankOpen] = useState(false);
  const rankRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setRewards(loadStudyRewards());
    const onUpdate = (e: Event) => {
      const detail = (e as CustomEvent<StudyRewardsState>).detail;
      setRewards(detail || loadStudyRewards());
    };
    window.addEventListener(REWARDS_EVENT, onUpdate);
    return () => window.removeEventListener(REWARDS_EVENT, onUpdate);
  }, []);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (rankRef.current && !rankRef.current.contains(e.target as Node)) {
        setRankOpen(false);
      }
    };
    window.addEventListener('mousedown', onDown);
    return () => window.removeEventListener('mousedown', onDown);
  }, []);

  const navItems = [
    { href: '/', label: 'Kho Đề Thi' },
    { href: '/#sec-free', label: 'Miễn Phí' },
    { href: '/#sec-nec', label: 'HSGQG (NEC)' },
    { href: '/#sec-ielts', label: 'IELTS Reading' },
    { href: '/vocab', label: 'Từ Vựng SRS' },
    { href: '/history', label: 'Lịch Sử' },
    { href: '/pricing', label: 'Bảng Giá VIP' },
  ];

  if (isAdmin) {
    navItems.push({ href: '/admin', label: 'Quản trị' });
  }

  const planBadgeLabel =
    profile?.plan === 'elite'
      ? 'VIP ELITE'
      : profile?.plan === 'pro'
      ? 'VIP PRO'
      : profile?.plan === 'sprint'
      ? 'VIP SPRINT'
      : isAdmin
      ? 'ADMIN'
      : null;

  const rank = getAcademicRank(rewards.points);

  return (
    <div className="sticky top-0 z-40 no-print">
      {/* Smooth Seamless Horizontal Marquee Announcement Strip (h-8, pauses on hover) */}
      {showAnnouncement && (
        <div
          id="top-announcement-strip"
          className="marquee-wrap relative flex h-8 items-center overflow-hidden bg-indigo-950 text-[11px] font-medium text-indigo-100"
        >
          <div className="flex-1 overflow-hidden pr-9">
            <div className="marquee-track items-center gap-10 whitespace-nowrap">
              {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((txt, idx) => (
                <span key={idx} className="inline-flex items-center gap-2">
                  <span>{txt}</span>
                  <span className="text-indigo-500">•</span>
                </span>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAnnouncement(false)}
            aria-label="Đóng thông báo"
            className="absolute right-2 top-1/2 -translate-y-1/2 rounded bg-indigo-950/90 p-1 text-indigo-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Clean, Spacious Top Navbar (h-16) */}
      <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          {/* Left: Crisp Rounded-Square Indigo LP LexiPeak Logo */}
          <Link href="/" id="nav-brand-link" className="flex shrink-0 items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 font-mono text-sm font-extrabold tracking-tight text-white shadow-xs transition-transform group-hover:scale-105">
              LP
            </div>
            <div className="leading-tight">
              <div className="text-base font-extrabold tracking-tight text-slate-900">
                LexiPeak
              </div>
              <div className="hidden sm:block text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                Practice Studio
              </div>
            </div>
          </Link>

          {/* Center: Uncluttered Horizontal Navigation Links */}
          <nav className="hidden xl:flex items-center gap-0.5" aria-label="Điều hướng chính">
            {navItems.map((item) => {
              const isHash = item.href.includes('#');
              const active =
                !isHash &&
                (item.href === '/'
                  ? pathname === '/'
                  : pathname.startsWith(item.href));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  id={`nav-link-${item.href.replace(/[^a-z0-9]/gi, '') || 'home'}`}
                  className={`rounded-lg px-2.5 py-1.5 text-[13px] font-semibold transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>

          {/* Right: Study Streak & LexiPoints Pill + VIP/User + CTA */}
          <div className="hidden md:flex shrink-0 items-center gap-2">
            {/* Gamification Pill: Streak Flame + LexiPoints + Academic Rank Popover */}
            <div ref={rankRef} className="relative">
              <button
                type="button"
                id="navbar-rewards-pill"
                onClick={() => setRankOpen((v) => !v)}
                title="Chuỗi ngày học & Điểm học thuật LexiPoints"
                className="inline-flex items-center gap-2 rounded-full border border-indigo-200/80 bg-gradient-to-r from-amber-50/90 via-white to-indigo-50/90 px-3 py-1.5 text-xs font-extrabold text-slate-800 shadow-2xs transition hover:border-indigo-300 hover:shadow-xs"
              >
                <span className="inline-flex items-center gap-1 text-amber-600">
                  <Flame className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
                  <span className="font-mono">{rewards.streakDays}</span>
                  <span className="hidden sm:inline text-[11px] font-bold">ngày</span>
                </span>
                <span className="h-3.5 w-px bg-slate-200" />
                <span className="inline-flex items-center gap-1 text-indigo-700 font-mono">
                  <Sparkles className="h-3 w-3 text-indigo-500" />
                  {rewards.points.toLocaleString('en-US')} LP
                </span>
              </button>

              {rankOpen && (
                <div
                  id="navbar-rank-popover"
                  className="absolute right-0 top-full z-50 mt-2 w-72 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xl ring-1 ring-black/5 space-y-3.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                        Học hàm hiện tại
                      </div>
                      <div className="mt-0.5 flex items-center gap-1.5">
                        <Trophy className="h-4 w-4 text-amber-500" />
                        <span className="text-sm font-extrabold text-slate-900">{rank.title}</span>
                      </div>
                    </div>
                    <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 font-mono text-xs font-extrabold text-indigo-700">
                      {rewards.points.toLocaleString('en-US')} LP
                    </span>
                  </div>

                  {/* Progress Bar to Next Rank */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px] font-semibold text-slate-500">
                      <span>Tiến độ thăng hạng</span>
                      {rank.nextRankTitle ? (
                        <span className="text-indigo-700 font-bold">
                          → {rank.nextRankTitle} ({rank.nextRankPoints} LP)
                        </span>
                      ) : (
                        <span className="text-amber-700 font-bold">Hạng tối đa ★</span>
                      )}
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        style={{ width: `${rank.progressPct}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-amber-500 transition-all duration-500"
                      />
                    </div>
                  </div>

                  {/* Today's Study Checklist */}
                  <div className="space-y-1.5 border-t border-slate-100 pt-2.5 text-xs">
                    <div className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      Mục tiêu luyện tập hôm nay
                    </div>
                    <div className="flex items-center justify-between text-slate-700">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        {rewards.todayExamDone ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 text-slate-300" />
                        )}
                        Hoàn thành 1 bài thi
                      </span>
                      <span className="font-mono text-[11px] font-bold text-emerald-700">+50 LP</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        {rewards.todayVocabCount > 0 ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 text-slate-300" />
                        )}
                        Ôn thẻ từ vựng SRS ({rewards.todayVocabCount})
                      </span>
                      <span className="font-mono text-[11px] font-bold text-indigo-700">+15 LP</span>
                    </div>
                    <div className="flex items-center justify-between text-slate-700">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        {rewards.todayWrongFixed ? (
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        ) : (
                          <Circle className="h-3.5 w-3.5 text-slate-300" />
                        )}
                        Làm lại câu sai
                      </span>
                      <span className="font-mono text-[11px] font-bold text-amber-700">+20 LP</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {isVip && planBadgeLabel ? (
              <button
                type="button"
                id="nav-vip-status-btn"
                onClick={() => openVipModal('elite', 'vietqr')}
                className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-extrabold text-amber-800 ring-1 ring-amber-300 hover:bg-amber-100"
              >
                <Crown className="h-3 w-3 text-amber-600" />
                {planBadgeLabel}
              </button>
            ) : null}

            {user ? (
              <div className="flex items-center gap-1.5">
                <div className="flex items-center gap-1.5 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-2.5">
                  <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                    {(profile?.displayName || user.email || 'U').charAt(0).toUpperCase()}
                  </div>
                  <span className="max-w-[90px] truncate text-xs font-semibold text-slate-700">
                    {profile?.displayName || user.email?.split('@')[0]}
                  </span>
                </div>
                <button
                  type="button"
                  id="nav-signout-btn"
                  onClick={() => signOut()}
                  title="Đăng xuất"
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-rose-600"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                id="nav-signin-btn"
                onClick={openAuthModal}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                <LogIn className="h-3.5 w-3.5 text-indigo-600" />
                Đăng nhập
              </button>
            )}

            <Link
              href="/exam/ielts-reading-texting-the-television?mode=practice"
              id="nav-try-now-cta"
              className="group inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-amber-600"
            >
              Thi thử ngay
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </Link>
          </div>

          <button
            type="button"
            id="nav-mobile-toggle"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 xl:hidden"
            aria-label="Mở menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 xl:hidden">
            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="rounded-lg px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {item.label}
                </Link>
              ))}
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-100 pt-3">
              <span className="inline-flex items-center gap-2 text-xs font-extrabold text-indigo-700">
                🔥 {rewards.streakDays} ngày · ✦ {rewards.points} LP
              </span>
              <Link
                href="/exam/ielts-reading-texting-the-television?mode=practice"
                onClick={() => setMobileOpen(false)}
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-2 text-xs font-extrabold text-white"
              >
                Thi thử ngay
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}

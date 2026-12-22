'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Crown,
  LogIn,
  LogOut,
  Menu,
  X,
  Flame,
  Sparkles,
  Search,
  Moon,
  Sun,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useSiteTheme } from '@/context/ThemeContext';
import {
  getDefaultRewards,
  loadStudyRewards,
  REWARDS_EVENT,
  StudyRewardsState,
} from '@/lib/study-rewards';
import { SovereignPassModal } from './SovereignPassModal';

const MARQUEE_ITEMS = [
  '🔥 Mới: Đề Chọn ĐTQG An Giang 2026–2027 Vòng 2 (Audio 29:33 + Script bấm-là-nghe)',
  '✨ IELTS Academic Reading Passage 3 chuẩn phòng máy (Matching Headings & Radio Matrix)',
  '🎯 AI Giám Khảo chấm Writing 4 tiêu chí kèm bài mẫu Band 8.5+',
  '🛡️ LexiPeak Edge Shield · Bảo mật chống bot & Tự lưu bài 180 phút',
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, profile, isVip, isAdmin, openAuthModal, signOut } = useAuth();
  const { isObsidian, toggleTheme } = useSiteTheme();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [rewards, setRewards] = useState<StudyRewardsState>(getDefaultRewards);
  const [passOpen, setPassOpen] = useState(false);

  useEffect(() => {
    setRewards(loadStudyRewards());
    const onUpdate = (e: Event) => {
      const detail = (e as CustomEvent<StudyRewardsState>).detail;
      setRewards(detail || loadStudyRewards());
    };
    window.addEventListener(REWARDS_EVENT, onUpdate);
    return () => window.removeEventListener(REWARDS_EVENT, onUpdate);
  }, []);

  // Global Ctrl+K / Cmd+K quick-search shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        const searchEl = document.getElementById('homepage-search-input') as HTMLInputElement | null;
        if (searchEl) {
          searchEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
          searchEl.focus();
        } else {
          router.push('/#sec-catalog');
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [router]);

  const handleQuickSearchClick = () => {
    const searchEl = document.getElementById('homepage-search-input') as HTMLInputElement | null;
    if (searchEl) {
      searchEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
      searchEl.focus();
    } else {
      router.push('/#sec-catalog');
    }
  };

  const navItems = [
    { href: '/', label: 'Kho Đề Thi' },
    { href: '/vocab', label: 'Học Từ Vựng' },
    { href: '/arena', label: 'Đấu Trường' },
    { href: '/pricing', label: 'Bảng Giá VIP' },
    { href: '/history', label: 'Lịch Sử' },
  ];

  if (isAdmin) {
    navItems.push({ href: '/admin', label: 'Quản Trị' });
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
      : 'FREE';

  return (
    <>
      <div className="sticky top-0 z-40 no-print">
        {/* Smooth Seamless Horizontal Marquee Announcement Strip (h-8, pauses on hover) */}
        {showAnnouncement && (
          <div
            id="top-announcement-strip"
            className={`marquee-wrap relative flex h-8 items-center overflow-hidden text-[11px] font-medium ${
              isObsidian
                ? 'border-b border-white/10 bg-[#0A1024] text-indigo-200'
                : 'bg-indigo-950 text-indigo-100'
            }`}
          >
            <div className="flex-1 overflow-hidden pr-9">
              <div className="marquee-track items-center gap-10 whitespace-nowrap">
                {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((txt, idx) => (
                  <span key={idx} className="inline-flex items-center gap-2">
                    <span>{txt}</span>
                    <span className="text-amber-400/70">✦</span>
                  </span>
                ))}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowAnnouncement(false)}
              aria-label="Đóng thông báo"
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded bg-black/30 p-1 text-indigo-200 hover:bg-white/15 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}

        {/* Luxury Glassmorphic Top Navbar (h-16) */}
        <header
          className={`border-b backdrop-blur-xl transition-colors ${
            isObsidian
              ? 'border-white/10 bg-[#080D1C]/85 text-slate-100'
              : 'border-slate-200/90 bg-white/95 text-slate-900'
          }`}
        >
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            {/* Left: Luminous Indigo LP Logo */}
            <Link href="/" id="nav-brand-link" className="flex shrink-0 items-center gap-2.5 group">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 font-mono text-sm font-extrabold tracking-tight text-white shadow-md shadow-indigo-500/30 ring-1 ring-white/20 transition-transform group-hover:scale-105">
                LP
              </div>
              <div className="leading-tight">
                <div
                  className={`text-base font-extrabold tracking-tight ${
                    isObsidian ? 'text-white' : 'text-slate-900'
                  }`}
                >
                  LexiPeak
                </div>
                <div
                  className={`hidden sm:block text-[10px] font-semibold uppercase tracking-wider ${
                    isObsidian ? 'text-indigo-300/75' : 'text-slate-400'
                  }`}
                >
                  Practice Studio
                </div>
              </div>
            </Link>

            {/* Center: Sleek Navigation Links */}
            <nav className="hidden lg:flex items-center gap-1" aria-label="Điều hướng chính">
              {navItems.map((item) => {
                const active =
                  item.href === '/' ? pathname === '/' : pathname?.startsWith(item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    id={`nav-link-${item.href.replace(/[^a-z0-9]/gi, '') || 'home'}`}
                    className={`rounded-lg px-3 py-1.5 text-[13px] font-semibold transition-colors whitespace-nowrap ${
                      active
                        ? isObsidian
                          ? 'bg-indigo-500/20 text-white ring-1 ring-indigo-400/35'
                          : 'bg-indigo-50 text-indigo-700'
                        : isObsidian
                        ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            {/* Right: Ctrl+K Search, Theme Toggle, Streak/LP Pill & Sovereign Pass Trigger */}
            <div className="hidden md:flex shrink-0 items-center gap-2">
              {/* Compact Ctrl+K Search Pill */}
              <button
                type="button"
                id="nav-search-pill"
                onClick={handleQuickSearchClick}
                title="Tìm nhanh đề thi (Ctrl+K)"
                className={`hidden xl:inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  isObsidian
                    ? 'border-white/12 bg-white/[0.04] text-slate-400 hover:border-indigo-400/40 hover:text-slate-200'
                    : 'border-slate-200 bg-slate-50 text-slate-500 hover:border-indigo-300 hover:text-slate-800'
                }`}
              >
                <Search className="h-3.5 w-3.5" />
                <span>Tìm đề...</span>
                <kbd
                  className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold ${
                    isObsidian ? 'bg-white/10 text-slate-300' : 'bg-white text-slate-500 ring-1 ring-slate-200'
                  }`}
                >
                  Ctrl K
                </kbd>
              </button>

              {/* Obsidian / Light Theme Toggle */}
              <button
                type="button"
                id="navbar-theme-toggle"
                onClick={toggleTheme}
                title={isObsidian ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Obsidian'}
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1.5 text-[11px] font-bold transition ${
                  isObsidian
                    ? 'border-white/15 bg-white/[0.06] text-amber-300 hover:bg-white/10'
                    : 'border-slate-200 bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {isObsidian ? (
                  <>
                    <Moon className="h-3.5 w-3.5 text-amber-300" />
                    <span className="hidden sm:inline">Obsidian</span>
                  </>
                ) : (
                  <>
                    <Sun className="h-3.5 w-3.5 text-amber-500" />
                    <span className="hidden sm:inline">Sáng</span>
                  </>
                )}
              </button>

              {/* Glowing Streak & LexiPoints Pill -> Opens 3D Sovereign Pass Modal */}
              <button
                type="button"
                id="navbar-rewards-pill"
                onClick={() => setPassOpen(true)}
                title="Mở Thẻ Học Viên Danh Dự (LexiPeak Sovereign Pass)"
                className={`inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-extrabold transition ${
                  isObsidian
                    ? 'border-amber-400/35 bg-gradient-to-r from-amber-500/15 via-indigo-500/15 to-amber-500/10 text-white shadow-sm shadow-amber-500/10 hover:border-amber-300/60'
                    : 'border-indigo-200/80 bg-gradient-to-r from-amber-50/90 via-white to-indigo-50/90 text-slate-800 hover:border-indigo-300'
                }`}
              >
                <span className="inline-flex items-center gap-1 text-amber-400">
                  <Flame className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                  <span className="font-mono">{rewards.streakDays}</span>
                  <span className="hidden sm:inline text-[11px] font-bold">ngày</span>
                </span>
                <span className={`h-3.5 w-px ${isObsidian ? 'bg-white/15' : 'bg-slate-200'}`} />
                <span
                  className={`inline-flex items-center gap-1 font-mono ${
                    isObsidian ? 'text-indigo-200' : 'text-indigo-700'
                  }`}
                >
                  <Sparkles className="h-3 w-3 text-indigo-400" />
                  {rewards.points.toLocaleString('en-US')} LP
                </span>
              </button>

              {/* User Avatar + Plan Badge (Clicks open 3D Sovereign Pass) */}
              {user ? (
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    id="nav-sovereign-pass-btn"
                    onClick={() => setPassOpen(true)}
                    className={`flex items-center gap-1.5 rounded-full border py-1 pl-1.5 pr-2.5 transition ${
                      isObsidian
                        ? 'border-white/15 bg-white/[0.06] text-white hover:border-amber-400/40'
                        : 'border-slate-200 bg-slate-50 text-slate-800 hover:border-indigo-300'
                    }`}
                  >
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-[11px] font-bold text-white">
                      {(profile?.displayName || user.email || 'U').charAt(0).toUpperCase()}
                    </div>
                    <span
                      className={`inline-flex items-center gap-0.5 rounded-full px-1.5 py-0.5 font-mono text-[9px] font-extrabold ${
                        isVip || isAdmin
                          ? 'bg-amber-400 text-slate-950'
                          : isObsidian
                          ? 'bg-white/10 text-slate-200'
                          : 'bg-slate-200 text-slate-700'
                      }`}
                    >
                      {(isVip || isAdmin) && <Crown className="h-2.5 w-2.5" />}
                      {planBadgeLabel}
                    </span>
                  </button>
                  <button
                    type="button"
                    id="nav-signout-btn"
                    onClick={() => signOut()}
                    title="Đăng xuất"
                    className={`rounded-lg p-1.5 transition ${
                      isObsidian
                        ? 'text-slate-400 hover:bg-white/10 hover:text-rose-400'
                        : 'text-slate-400 hover:bg-slate-100 hover:text-rose-600'
                    }`}
                  >
                    <LogOut className="h-4 w-4" />
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  id="nav-signin-btn"
                  onClick={openAuthModal}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition ${
                    isObsidian
                      ? 'bg-white text-slate-950 shadow-sm hover:bg-indigo-50'
                      : 'border border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                  }`}
                >
                  <LogIn className="h-3.5 w-3.5 text-indigo-600" />
                  Đăng nhập
                </button>
              )}
            </div>

            {/* Mobile Toggle */}
            <button
              type="button"
              id="nav-mobile-toggle"
              onClick={() => setMobileOpen((v) => !v)}
              className={`rounded-lg p-2 lg:hidden ${
                isObsidian ? 'text-slate-200 hover:bg-white/10' : 'text-slate-600 hover:bg-slate-100'
              }`}
              aria-label="Mở menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>

          {mobileOpen && (
            <div
              className={`border-t px-4 py-3 lg:hidden ${
                isObsidian
                  ? 'border-white/10 bg-[#0A1022] text-slate-100'
                  : 'border-slate-200 bg-white text-slate-800'
              }`}
            >
              <div className="flex flex-col gap-1">
                {navItems.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={`rounded-lg px-3 py-2 text-sm font-semibold ${
                      isObsidian ? 'hover:bg-white/5' : 'hover:bg-slate-50'
                    }`}
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
              <div className="mt-3 flex items-center justify-between gap-2 border-t border-white/10 pt-3">
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    setPassOpen(true);
                  }}
                  className="inline-flex items-center gap-2 text-xs font-extrabold text-amber-400"
                >
                  🔥 {rewards.streakDays} ngày · ✦ {rewards.points} LP
                </button>
                <button
                  type="button"
                  onClick={toggleTheme}
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 px-3 py-1.5 text-xs font-bold"
                >
                  {isObsidian ? '☀️ Chế độ Sáng' : '🌙 Obsidian'}
                </button>
              </div>
            </div>
          )}
        </header>
      </div>

      {/* Interactive 3D Holographic LexiPeak Sovereign Pass Modal */}
      <SovereignPassModal
        open={passOpen}
        onClose={() => setPassOpen(false)}
        rewards={rewards}
      />
    </>
  );
}

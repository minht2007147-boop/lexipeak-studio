'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Crown,
  LogIn,
  LogOut,
  Menu,
  X,
  ArrowRight,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, isVip, isAdmin, openAuthModal, openVipModal, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [showAnnouncement, setShowAnnouncement] = useState(true);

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

  return (
    <div className="sticky top-0 z-40 no-print">
      {/* Slim Top Announcement Strip (h-8) */}
      {showAnnouncement && (
        <div
          id="top-announcement-strip"
          className="flex h-8 items-center justify-center bg-indigo-950 px-4 text-[11px] font-medium text-indigo-100"
        >
          <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-2">
            <div className="flex flex-1 items-center justify-center gap-1.5 truncate">
              <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-400" />
              <span className="truncate">
                Cập nhật đề Chọn ĐTQG 2026–2027 &amp; IELTS Reading chuẩn phòng máy mỗi tuần · Hỗ trợ Audio Script bấm-là-nghe
              </span>
            </div>
            <button
              type="button"
              onClick={() => setShowAnnouncement(false)}
              aria-label="Đóng thông báo"
              className="shrink-0 rounded p-0.5 text-indigo-300 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Clean, Spacious Top Navbar (h-16) */}
      <header className="border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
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
          <nav className="hidden lg:flex items-center gap-1" aria-label="Điều hướng chính">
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

          {/* Right: User/VIP Pill + High-Contrast CTA */}
          <div className="hidden md:flex shrink-0 items-center gap-2">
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
                  <span className="max-w-[100px] truncate text-xs font-semibold text-slate-700">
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
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-500 px-4 py-2 text-xs font-extrabold text-white shadow-xs transition hover:bg-amber-600"
            >
              Thi thử ngay
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          <button
            type="button"
            id="nav-mobile-toggle"
            onClick={() => setMobileOpen((v) => !v)}
            className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
            aria-label="Mở menu"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {mobileOpen && (
          <div className="border-t border-slate-200 bg-white px-4 py-3 lg:hidden">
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
              {user ? (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    signOut();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"
                >
                  <LogOut className="h-3.5 w-3.5" />
                  Đăng xuất
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileOpen(false);
                    openAuthModal();
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-bold text-slate-700"
                >
                  <LogIn className="h-3.5 w-3.5 text-indigo-600" />
                  Đăng nhập
                </button>
              )}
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

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  BookOpen,
  Sparkles,
  History,
  Crown,
  ShieldCheck,
  LogIn,
  LogOut,
  Menu,
  X,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export function Navbar() {
  const pathname = usePathname();
  const { user, profile, isVip, isAdmin, openAuthModal, openVipModal, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems = [
    { href: '/', label: 'Kho đề thi', icon: BookOpen },
    { href: '/vocab', label: 'Từ vựng SRS', icon: Sparkles },
    { href: '/history', label: 'Lịch sử làm bài', icon: History },
    { href: '/pricing', label: 'Bảng giá VIP', icon: Crown },
  ];

  if (isAdmin) {
    navItems.push({ href: '/admin', label: 'Quản trị CMS', icon: ShieldCheck });
  }

  const planBadgeLabel =
    profile?.plan === 'elite'
      ? 'VIP ELITE'
      : profile?.plan === 'pro'
      ? 'VIP PRO'
      : profile?.plan === 'sprint'
      ? 'VIP SPRINT'
      : isAdmin
      ? 'ADMIN VIP'
      : null;

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/90 bg-white/95 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-4">
          <Link href="/" id="nav-brand-link" className="flex items-center gap-2.5 group">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-sm transition-transform group-hover:scale-105">
              <GraduationCap className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-base font-bold tracking-tight text-slate-900">
                  LexiPeak
                </span>
                <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  Studio Live
                </span>
              </div>
              <p className="hidden text-[11px] font-medium text-slate-500 sm:block">
                HSGQG · Chuyên Anh · IELTS Academic
              </p>
            </div>
          </Link>
        </div>

        <nav className="hidden md:flex items-center gap-1" aria-label="Điều hướng chính">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active =
              item.href === '/'
                ? pathname === '/' || pathname.startsWith('/exam/')
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                id={`nav-link-${item.href.replace('/', '') || 'home'}`}
                className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                  active
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="hidden md:flex items-center gap-2.5">
          {isVip && planBadgeLabel ? (
            <button
              type="button"
              id="nav-vip-status-btn"
              onClick={() => openVipModal('elite', 'vietqr')}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 ring-1 ring-amber-300 transition hover:bg-amber-100"
            >
              <Crown className="h-3.5 w-3.5 text-amber-600" />
              {planBadgeLabel}
            </button>
          ) : (
            <button
              type="button"
              id="nav-upgrade-vip-btn"
              onClick={() => openVipModal('pro', 'vietqr')}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition hover:bg-amber-600"
            >
              <Crown className="h-3.5 w-3.5" />
              Mở khóa VIP
            </button>
          )}

          {user ? (
            <div className="flex items-center gap-2 pl-1">
              <div className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 py-1 pl-1.5 pr-3">
                <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-600 text-xs font-bold text-white">
                  {(profile?.displayName || user.email || 'U').charAt(0).toUpperCase()}
                </div>
                <span className="max-w-[130px] truncate text-xs font-semibold text-slate-700">
                  {profile?.displayName || user.email?.split('@')[0]}
                </span>
              </div>
              <button
                type="button"
                id="nav-signout-btn"
                onClick={() => signOut()}
                title="Đăng xuất"
                className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-rose-600"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          ) : (
            <button
              type="button"
              id="nav-signin-btn"
              onClick={openAuthModal}
              className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-indigo-700"
            >
              <LogIn className="h-3.5 w-3.5" />
              Đăng nhập
            </button>
          )}
        </div>

        <button
          type="button"
          id="nav-mobile-toggle"
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 md:hidden"
          aria-label="Mở menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-slate-200 bg-white px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${
                    active ? 'bg-indigo-50 text-indigo-700' : 'text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className="h-4 w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                openVipModal('pro', 'vietqr');
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-amber-500 px-3 py-2 text-xs font-semibold text-white"
            >
              <Crown className="h-3.5 w-3.5" />
              {planBadgeLabel || 'Nâng cấp VIP'}
            </button>
            {user ? (
              <button
                type="button"
                onClick={() => {
                  setMobileOpen(false);
                  signOut();
                }}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700"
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
                className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white"
              >
                <LogIn className="h-3.5 w-3.5" />
                Đăng nhập
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}

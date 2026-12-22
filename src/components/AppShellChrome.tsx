'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from './Navbar';
import { ObsidianBackdrop } from './ObsidianBackdrop';
import { CommandPalette } from './CommandPalette';
import { useSiteTheme } from '@/context/ThemeContext';

export function AppShellChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { isObsidian } = useSiteTheme();
  const isExamRoom = pathname?.startsWith('/exam/');

  // Keep /exam/[slug] 100% isolated with its own Light / Warm Paper / High-Contrast themes
  if (isExamRoom) {
    return <>{children}</>;
  }

  // Native Obsidian Sovereign dark-glass pages: /, /arena, /vocab, /pricing, /history
  const isAdminRoute = pathname?.startsWith('/admin');

  return (
    <div
      className={`relative flex min-h-screen flex-col transition-colors duration-300 ${
        isObsidian
          ? isAdminRoute
            ? 'bg-[#060913] text-slate-900'
            : 'obsidian-shell text-slate-100'
          : 'bg-[#F7F8FC] text-slate-900'
      }`}
    >
      <ObsidianBackdrop />
      <Navbar />
      <CommandPalette />
      <main className="relative z-10 flex-1">
        {isObsidian && isAdminRoute ? (
          <div className="mx-auto my-5 max-w-7xl px-3 sm:px-6 lg:px-8">
            <div className="rounded-3xl border border-white/15 bg-[#F8FAFC]/96 shadow-2xl shadow-black/50 backdrop-blur-md">
              {children}
            </div>
          </div>
        ) : (
          children
        )}
      </main>
      <footer
        className={`relative z-10 border-t py-6 transition-colors ${
          isObsidian
            ? 'border-white/10 bg-[#070B16]/90 text-slate-400 backdrop-blur-md'
            : 'border-slate-200/80 bg-white text-slate-500'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs sm:flex-row sm:px-6 lg:px-8">
          <p className={`font-medium ${isObsidian ? 'text-slate-300' : 'text-slate-600'}`}>
            © {new Date().getFullYear()} LexiPeak Practice Studio · Obsidian Sovereign Edition.
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <span>HSGQG (NEC)</span>
            <span className="opacity-40">·</span>
            <span>Chuyên Anh 10</span>
            <span className="opacity-40">·</span>
            <span>Olympic 30/4</span>
            <span className="opacity-40">·</span>
            <span>IELTS Academic</span>
          </div>
        </div>
      </footer>
    </div>
  );
}

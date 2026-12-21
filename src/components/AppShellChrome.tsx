'use client';

import React from 'react';
import { usePathname } from 'next/navigation';
import { Navbar } from './Navbar';

export function AppShellChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const isExamRoom = pathname?.startsWith('/exam/');

  if (isExamRoom) {
    return <>{children}</>;
  }

  return (
    <>
      <Navbar />
      <main className="flex-1">{children}</main>
      <footer className="border-t border-slate-200/80 bg-white py-6">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p className="font-medium text-slate-600">
            © {new Date().getFullYear()} LexiPeak Practice Studio · Không gian luyện đề học thuật chuyên sâu.
          </p>
          <div className="flex items-center gap-4">
            <span>HSGQG (NEC)</span>
            <span>·</span>
            <span>Chuyên Anh 10</span>
            <span>·</span>
            <span>Olympic 30/4</span>
            <span>·</span>
            <span>IELTS Academic</span>
          </div>
        </div>
      </footer>
    </>
  );
}

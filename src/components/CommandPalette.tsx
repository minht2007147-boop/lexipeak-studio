'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import {
  Search,
  FileText,
  Swords,
  BookOpen,
  History,
  Crown,
  Moon,
  Sun,
  Award,
  ArrowRight,
  X,
  Home,
} from 'lucide-react';
import { ALL_SEED_SUMMARIES } from '@/lib/seed';
import { useSiteTheme } from '@/context/ThemeContext';

export const OPEN_CMDK_EVENT = 'lexipeak:open-cmdk';
export const OPEN_SOVEREIGN_PASS_EVENT = 'lexipeak:open-sovereign-pass';

interface PaletteItem {
  id: string;
  group: 'Đề Thi Thực Chiến' | 'Điều Hướng Nhanh' | 'Thao Tác Tức Thì';
  title: string;
  subtitle: string;
  keywords: string;
  badge?: string;
  icon: 'exam' | 'home' | 'arena' | 'vocab' | 'history' | 'pricing' | 'theme' | 'pass';
  action: () => void;
}

function fuzzyMatch(query: string, target: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const hay = target.toLowerCase();
  if (hay.includes(q)) return true;
  // Subsequence fuzzy fallback
  let qi = 0;
  for (let i = 0; i < hay.length && qi < q.length; i++) {
    if (hay[i] === q[qi]) qi++;
  }
  return qi === q.length;
}

export function CommandPalette() {
  const pathname = usePathname();
  const router = useRouter();
  const { isObsidian, toggleTheme } = useSiteTheme();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const isExamRoom = pathname?.startsWith('/exam/');

  // Global Ctrl+K / Cmd+K & custom event trigger (disabled inside /exam/ to protect Real Exam Mode)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        if (isExamRoom) return;
        e.preventDefault();
        setOpen((v) => !v);
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        setOpen(false);
      }
    };

    const onOpenEvent = () => {
      if (isExamRoom) return;
      setOpen(true);
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener(OPEN_CMDK_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener(OPEN_CMDK_EVENT, onOpenEvent);
    };
  }, [isExamRoom, open]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setSelectedIdx(0);
      window.setTimeout(() => inputRef.current?.focus(), 20);
    }
  }, [open]);

  const allItems = useMemo<PaletteItem[]>(() => {
    const closeAnd = (fn: () => void) => () => {
      setOpen(false);
      fn();
    };

    const examItems: PaletteItem[] = ALL_SEED_SUMMARIES.map((exam) => ({
      id: `exam-${exam.slug}`,
      group: 'Đề Thi Thực Chiến',
      title: exam.title,
      subtitle: `${exam.category} · ${exam.durationMin} phút · ${exam.questionCount} câu`,
      keywords: `${exam.title} ${exam.slug} ${exam.category} ${exam.provinceOrSource} ${exam.tags.join(' ')}`,
      badge: exam.access === 'vip' ? 'VIP' : 'FREE',
      icon: 'exam',
      action: closeAnd(() => router.push(`/exam/${exam.slug}`)),
    }));

    const navItems: PaletteItem[] = [
      {
        id: 'nav-home',
        group: 'Điều Hướng Nhanh',
        title: 'Kho Đề Thi',
        subtitle: 'Trang chủ Obsidian Sovereign & 3D Fanned Deck',
        keywords: 'kho de thi trang chu home catalog',
        icon: 'home',
        action: closeAnd(() => router.push('/')),
      },
      {
        id: 'nav-arena',
        group: 'Điều Hướng Nhanh',
        title: 'Đấu Trường 60s',
        subtitle: 'Thi đấu tốc độ C2 Idioms, Word Formation & IELTS Paraphrase',
        keywords: 'dau truong arena 60s speed duel blitz',
        badge: 'LIVE',
        icon: 'arena',
        action: closeAnd(() => router.push('/arena')),
      },
      {
        id: 'nav-vocab',
        group: 'Điều Hướng Nhanh',
        title: 'Từ Vựng SRS',
        subtitle: 'Thẻ 3D C1–C2 SM-2 & phát âm chuẩn Anh-Anh (UK)',
        keywords: 'tu vung vocab srs flashcard 3d',
        icon: 'vocab',
        action: closeAnd(() => router.push('/vocab')),
      },
      {
        id: 'nav-history',
        group: 'Điều Hướng Nhanh',
        title: 'Lịch Sử',
        subtitle: 'Biểu đồ điểm số, lượt nộp bài & xuất PDF',
        keywords: 'lich su history score report pdf',
        icon: 'history',
        action: closeAnd(() => router.push('/history')),
      },
      {
        id: 'nav-pricing',
        group: 'Điều Hướng Nhanh',
        title: 'Bảng Giá VIP',
        subtitle: '4 gói VIP & Thanh toán Vietcombank VietQR tự động',
        keywords: 'bang gia vip pricing vietqr pin',
        icon: 'pricing',
        action: closeAnd(() => router.push('/pricing')),
      },
    ];

    const quickActions: PaletteItem[] = [
      {
        id: 'action-theme',
        group: 'Thao Tác Tức Thì',
        title: 'Đổi giao diện Obsidian / Sáng',
        subtitle: isObsidian ? 'Đang dùng Obsidian Sovereign → Chuyển sang Sáng' : 'Đang dùng Sáng → Chuyển sang Obsidian Sovereign',
        keywords: 'doi giao dien theme obsidian dark light sang toi',
        icon: 'theme',
        action: closeAnd(() => toggleTheme()),
      },
      {
        id: 'action-pass',
        group: 'Thao Tác Tức Thì',
        title: 'Mở Thẻ Học Giả 3D',
        subtitle: 'Xem LexiPeak Sovereign Pass, Streak & LexiPoints',
        keywords: 'the hoc gia 3d sovereign pass streak lp rank',
        icon: 'pass',
        action: closeAnd(() => window.dispatchEvent(new CustomEvent(OPEN_SOVEREIGN_PASS_EVENT))),
      },
    ];

    return [...examItems, ...navItems, ...quickActions];
  }, [isObsidian, router, toggleTheme]);

  const filtered = useMemo(
    () => allItems.filter((item) => fuzzyMatch(query, `${item.title} ${item.subtitle} ${item.keywords}`)),
    [allItems, query]
  );

  useEffect(() => {
    setSelectedIdx(0);
  }, [query]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length > 0 ? (i + 1) % filtered.length : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIdx((i) => (filtered.length > 0 ? (i - 1 + filtered.length) % filtered.length : 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      filtered[selectedIdx]?.action();
    }
  };

  if (!open) return null;

  const renderIcon = (icon: PaletteItem['icon']) => {
    switch (icon) {
      case 'exam':
        return <FileText className="h-4 w-4 text-indigo-400" />;
      case 'home':
        return <Home className="h-4 w-4 text-slate-400" />;
      case 'arena':
        return <Swords className="h-4 w-4 text-amber-400" />;
      case 'vocab':
        return <BookOpen className="h-4 w-4 text-emerald-400" />;
      case 'history':
        return <History className="h-4 w-4 text-sky-400" />;
      case 'pricing':
        return <Crown className="h-4 w-4 text-amber-400" />;
      case 'theme':
        return isObsidian ? <Sun className="h-4 w-4 text-amber-300" /> : <Moon className="h-4 w-4 text-indigo-400" />;
      case 'pass':
        return <Award className="h-4 w-4 text-amber-400" />;
    }
  };

  return (
    <div
      id="command-palette-modal"
      role="dialog"
      aria-modal="true"
      aria-label="LexiPeak Command Palette"
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/70 px-4 pt-16 sm:pt-24 backdrop-blur-md"
      onClick={() => setOpen(false)}
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-white/15 bg-[#0B1122]/95 text-slate-100 shadow-2xl shadow-black/70"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Input Header */}
        <div className="flex items-center gap-3 border-b border-white/10 px-4 py-3.5">
          <Search className="h-4 w-4 shrink-0 text-indigo-400" />
          <input
            ref={inputRef}
            id="command-palette-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleInputKeyDown}
            placeholder="Tìm nhanh đề thi (An Giang, IELTS-R02...), Đấu Trường, Từ vựng SRS..."
            className="flex-1 bg-transparent text-sm font-medium text-white placeholder:text-slate-400 focus:outline-none"
          />
          <button
            type="button"
            id="command-palette-close-btn"
            onClick={() => setOpen(false)}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Results List */}
        <div className="studio-scroll max-h-[380px] overflow-y-auto p-2 space-y-1">
          {filtered.length === 0 ? (
            <div className="py-10 text-center text-xs text-slate-400">
              Không tìm thấy kết quả khớp với “{query}”.
            </div>
          ) : (
            filtered.map((item, idx) => {
              const active = idx === selectedIdx;
              const prevGroup = idx > 0 ? filtered[idx - 1].group : null;
              const showGroupHeader = item.group !== prevGroup;
              return (
                <React.Fragment key={item.id}>
                  {showGroupHeader && (
                    <div className="px-3 pt-2 pb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                      {item.group}
                    </div>
                  )}
                  <button
                    type="button"
                    id={`cmdk-item-${item.id}`}
                    onMouseEnter={() => setSelectedIdx(idx)}
                    onClick={item.action}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition ${
                      active
                        ? 'bg-indigo-500/25 text-white ring-1 ring-indigo-400/50'
                        : 'text-slate-200 hover:bg-white/[0.05]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.06]">
                        {renderIcon(item.icon)}
                      </span>
                      <div className="min-w-0">
                        <div className="truncate text-xs sm:text-sm font-bold">{item.title}</div>
                        <div className="truncate text-[11px] text-slate-400">{item.subtitle}</div>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      {item.badge && (
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-extrabold ${
                            item.badge === 'VIP'
                              ? 'bg-amber-500/20 text-amber-300'
                              : item.badge === 'LIVE'
                              ? 'bg-rose-500/20 text-rose-300'
                              : 'bg-emerald-500/20 text-emerald-300'
                          }`}
                        >
                          {item.badge}
                        </span>
                      )}
                      <ArrowRight className={`h-3.5 w-3.5 ${active ? 'text-indigo-300' : 'text-slate-600'}`} />
                    </div>
                  </button>
                </React.Fragment>
              );
            })
          )}
        </div>

        {/* Footer Hints */}
        <div className="flex items-center justify-between border-t border-white/10 bg-black/20 px-4 py-2 text-[10px] font-semibold text-slate-400">
          <div className="flex items-center gap-3">
            <span>↑↓ Chọn</span>
            <span>↵ Mở</span>
            <span>ESC Đóng</span>
          </div>
          <span className="font-mono text-indigo-300">LexiPeak Command · Ctrl+K</span>
        </div>
      </div>
    </div>
  );
}

'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Crown, Headphones, Star, Sparkles, Clock } from 'lucide-react';

export interface DeckEdition {
  id: 'gold' | 'sapphire' | 'emerald';
  slug: string;
  editionLabel: string;
  badge: string;
  durationTag: string;
  title: string;
  subtitle: string;
  code: string;
  statsText: string;
  glowRgba: string;
  borderClass: string;
  surfaceGradient: string;
  accentText: string;
  ctaClass: string;
  isVip: boolean;
}

const DECK_EDITIONS: DeckEdition[] = [
  {
    id: 'sapphire',
    slug: 'ielts-reading-texting-the-television',
    editionLabel: 'SAPPHIRE ACADEMIC EDITION',
    badge: 'MIỄN PHÍ · PASSAGE 3',
    durationTag: '20p',
    title: 'IELTS Academic Mock Test',
    subtitle: 'Texting the Television · Reading',
    code: 'IELTS-R02',
    statsText: '7 Đoạn A–G · 13 Câu CBT',
    glowRgba: 'rgba(59, 130, 246, 0.34)',
    borderClass: 'border-sky-400/50',
    surfaceGradient: 'from-[#0D2149] via-[#0B1733] to-[#070E20]',
    accentText: 'text-sky-300',
    ctaClass: 'from-sky-400 via-indigo-500 to-indigo-600 text-white shadow-sky-500/30',
    isVip: false,
  },
  {
    id: 'gold',
    slug: 'de-chon-dtqg-an-giang-2026-2027-vong-2',
    editionLabel: 'GOLD SOVEREIGN EDITION',
    badge: 'VIP · FULL 4 KỸ NĂNG',
    durationTag: '180p',
    title: 'Đề Chọn ĐTQG HSG Quốc Gia',
    subtitle: 'An Giang 2026–2027 (Vòng 2)',
    code: 'NEC · AG-V2',
    statsText: '105 Câu + 2 Bài Viết · Audio 29:33',
    glowRgba: 'rgba(245, 158, 11, 0.36)',
    borderClass: 'border-amber-400/65',
    surfaceGradient: 'from-[#2A1D0A] via-[#1B1510] to-[#0C0B12]',
    accentText: 'text-amber-300',
    ctaClass: 'from-amber-300 via-amber-400 to-amber-500 text-slate-950 shadow-amber-500/35',
    isVip: true,
  },
  {
    id: 'emerald',
    slug: 'chuyen-anh-tphcm',
    editionLabel: 'EMERALD HONORS EDITION',
    badge: 'MIỄN PHÍ · CHUYÊN ANH 10',
    durationTag: '35p',
    title: 'Chuyên Anh 10 · Olympic 30/4',
    subtitle: 'Use of English & Transformation',
    code: 'CA-HCM · B2–C2',
    statsText: 'Chuẩn Sở GD&ĐT · Chấm Tự Động',
    glowRgba: 'rgba(16, 185, 129, 0.32)',
    borderClass: 'border-emerald-400/50',
    surfaceGradient: 'from-[#072C24] via-[#0A1F1D] to-[#071117]',
    accentText: 'text-emerald-300',
    ctaClass: 'from-emerald-400 via-teal-500 to-emerald-600 text-slate-950 shadow-emerald-500/30',
    isVip: false,
  },
];

function EditionCrestSvg({ id }: { id: DeckEdition['id'] }) {
  const stroke =
    id === 'gold' ? '#FBBF24' : id === 'sapphire' ? '#60A5FA' : '#34D399';
  return (
    <svg className="h-12 w-12" viewBox="0 0 64 64" fill="none" aria-hidden="true">
      <circle cx="32" cy="32" r="28" stroke={stroke} strokeOpacity="0.35" strokeWidth="1.5" />
      <circle cx="32" cy="32" r="22" stroke={stroke} strokeOpacity="0.6" strokeWidth="1" strokeDasharray="3 3" />
      <path
        d="M32 14L44 21V34C44 42.5 38.8 48.2 32 51C25.2 48.2 20 42.5 20 34V21L32 14Z"
        stroke={stroke}
        strokeWidth="1.8"
        fill={stroke}
        fillOpacity="0.12"
      />
      <path
        d="M27 32.5L30.5 36L37.5 28"
        stroke={stroke}
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function InteractiveFannedDeck({ isObsidian }: { isObsidian: boolean }) {
  // Index 1 is Gold Sovereign (An Giang V2) centered by default
  const [centerIdx, setCenterIdx] = useState<number>(1);
  const [parallax, setParallax] = useState({ rx: 0, ry: 0 });

  const activeEdition = DECK_EDITIONS[centerIdx];

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (
      typeof window !== 'undefined' &&
      (window.matchMedia('(prefers-reduced-motion: reduce)').matches ||
        window.matchMedia('(pointer: coarse)').matches)
    ) {
      return;
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setParallax({ rx: -y * 8, ry: x * 10 });
  };

  // Compute slot position relative to centerIdx: -1 (left), 0 (center), +1 (right)
  const getRelativeSlot = (idx: number): -1 | 0 | 1 => {
    const diff = (idx - centerIdx + 3) % 3;
    if (diff === 0) return 0;
    if (diff === 1) return 1;
    return -1;
  };

  return (
    <div
      id="interactive-3d-fanned-deck"
      className="relative mx-auto flex max-w-4xl flex-col items-center pt-3 pb-2"
      onMouseMove={handleMouseMove}
      onMouseLeave={() => setParallax({ rx: 0, ry: 0 })}
    >
      {/* Dynamic Ambient Radial Glow Shifting with Active Edition */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute left-1/2 top-1/2 -z-0 h-72 w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-all duration-500"
        style={{
          background: `radial-gradient(circle, ${activeEdition.glowRgba} 0%, transparent 70%)`,
          opacity: isObsidian ? 0.95 : 0.45,
        }}
      />

      {/* 3D Perspective Stage */}
      <div
        className="relative z-10 flex h-[310px] sm:h-[330px] w-full items-center justify-center"
        style={{ perspective: '1200px' }}
      >
        <div
          className="pointer-events-none relative flex h-full w-full items-center justify-center"
          style={{
            transform: `rotateX(${parallax.rx}deg) rotateY(${parallax.ry}deg)`,
            transition: 'transform 0.22s ease-out',
            transformStyle: 'preserve-3d',
          }}
        >
          {DECK_EDITIONS.map((card, idx) => {
            const slot = getRelativeSlot(idx);
            const isCenter = slot === 0;
            const transformStyle =
              slot === 0
                ? 'translate3d(0px, -6px, 36px) rotateY(0deg) rotateZ(0deg) scale(1)'
                : slot === -1
                ? 'translate3d(-230px, 12px, 4px) rotateY(15deg) rotateZ(-6deg) scale(0.88)'
                : 'translate3d(230px, 12px, 4px) rotateY(-15deg) rotateZ(6deg) scale(0.88)';

            return (
              <button
                key={card.id}
                type="button"
                id={`deck-card-${card.id}`}
                data-deck-slot={slot === 0 ? 'center' : slot === -1 ? 'left' : 'right'}
                onClick={() => setCenterIdx(idx)}
                style={{
                  transform: transformStyle,
                  zIndex: isCenter ? 30 : 20,
                  transition: 'transform 0.55s cubic-bezier(0.22, 1, 0.36, 1), opacity 0.35s ease, box-shadow 0.4s ease',
                }}
                className={`pointer-events-auto group absolute flex h-[285px] sm:h-[300px] w-[225px] sm:w-[245px] flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br p-5 text-left shadow-2xl ${card.surfaceGradient} ${card.borderClass} ${
                  isCenter
                    ? 'opacity-100 ring-2 ring-white/20 shadow-black/70'
                    : 'opacity-85 hover:opacity-100 cursor-pointer shadow-black/50'
                }`}
              >
                {/* Book spine crease */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute inset-y-0 left-0 w-3 bg-gradient-to-r from-black/50 via-white/15 to-transparent"
                />

                {/* Top metallic sheen */}
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -right-12 -top-12 h-36 w-36 rounded-full bg-white/10 blur-2xl"
                />

                {/* Top Row: Stars + Duration Tag */}
                <div className="relative z-10 flex items-center justify-between gap-2 pl-1">
                  <div className="flex items-center gap-0.5 text-amber-400">
                    {[1, 2, 3, 4, 5].map((n) => (
                      <Star key={n} className="h-2.5 w-2.5 fill-amber-400" />
                    ))}
                  </div>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] font-extrabold text-white ring-1 ring-white/15">
                    <Clock className="h-2.5 w-2.5" />
                    {card.durationTag}
                  </span>
                </div>

                {/* Center Crest + Edition Title */}
                <div className="relative z-10 flex flex-col items-center text-center pl-1 space-y-2">
                  <EditionCrestSvg id={card.id} />
                  <div className={`font-mono text-[9px] font-extrabold uppercase tracking-[0.18em] ${card.accentText}`}>
                    {card.editionLabel}
                  </div>
                  <h3 className="text-[15px] font-extrabold leading-snug text-white">
                    {card.title}
                  </h3>
                  <p className="text-[11px] font-medium text-slate-300 leading-tight">
                    {card.subtitle}
                  </p>
                </div>

                {/* Bottom Footer */}
                <div className="relative z-10 flex items-center justify-between gap-1 border-t border-white/10 pt-2.5 pl-1">
                  <span className="font-mono text-[10px] font-extrabold text-white/90">
                    {card.code}
                  </span>
                  <span className={`inline-flex items-center gap-1 text-[10px] font-bold ${card.accentText}`}>
                    {card.isVip ? <Crown className="h-3 w-3" /> : <Sparkles className="h-3 w-3" />}
                    {card.isVip ? 'VIP' : 'FREE'}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Centered Active Edition Summary & Primary CTA Pill */}
      <div className="relative z-20 mt-2 flex flex-col items-center gap-2.5 text-center">
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-bold ${
            isObsidian
              ? 'border-white/15 bg-white/[0.05] text-slate-200'
              : 'border-slate-200 bg-white text-slate-700 shadow-2xs'
          }`}
        >
          {activeEdition.id === 'gold' && <Headphones className="h-3.5 w-3.5 text-amber-400" />}
          <span>{activeEdition.title}</span>
          <span className="opacity-40">·</span>
          <span className="font-mono text-[10px] opacity-80">{activeEdition.statsText}</span>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href={`/exam/${activeEdition.slug}`}
            id="deck-active-cta-btn"
            className={`inline-flex items-center gap-2 rounded-full bg-gradient-to-r px-6 py-2.5 text-sm font-extrabold shadow-lg transition hover:-translate-y-0.5 hover:brightness-105 ${activeEdition.ctaClass}`}
          >
            Vào Phòng Thi Ngay
            <ArrowRight className="h-4 w-4" />
          </Link>
          <span
            className={`text-[11px] font-medium ${
              isObsidian ? 'text-slate-400' : 'text-slate-500'
            }`}
          >
            Bấm thẻ hai bên để xoay bộ đề
          </span>
        </div>
      </div>
    </div>
  );
}

import React from 'react';
import { ExamSummary } from '@/types/exam';

const PALETTES: Record<
  ExamSummary['coverTheme'],
  { bg: string; primary: string; secondary: string; accent: string; text: string }
> = {
  amber: {
    bg: '#FFFBEB',
    primary: '#D97706',
    secondary: '#F59E0B',
    accent: '#FDE68A',
    text: '#78350F',
  },
  indigo: {
    bg: '#EEF2FF',
    primary: '#4F46E5',
    secondary: '#6366F1',
    accent: '#C7D2FE',
    text: '#312E81',
  },
  emerald: {
    bg: '#ECFDF5',
    primary: '#059669',
    secondary: '#10B981',
    accent: '#A7F3D0',
    text: '#064E3B',
  },
  rose: {
    bg: '#FFF1F2',
    primary: '#E11D48',
    secondary: '#FB7185',
    accent: '#FECDD3',
    text: '#881337',
  },
  cyan: {
    bg: '#ECFEFF',
    primary: '#0891B2',
    secondary: '#06B6D4',
    accent: '#A5F3FC',
    text: '#164E63',
  },
  slate: {
    bg: '#F1F5F9',
    primary: '#334155',
    secondary: '#64748B',
    accent: '#CBD5E1',
    text: '#0F172A',
  },
};

export function ExamSvgCover({
  theme,
  category,
  level,
  durationMin,
  hasAudio,
}: {
  theme: ExamSummary['coverTheme'];
  category: string;
  level: string;
  durationMin: number;
  hasAudio: boolean;
}) {
  const p = PALETTES[theme] || PALETTES.indigo;

  return (
    <div
      className="relative h-28 w-full overflow-hidden border-b border-slate-100 select-none"
      style={{ backgroundColor: p.bg }}
    >
      <svg
        viewBox="0 0 400 120"
        className="h-full w-full"
        preserveAspectRatio="xMidYMid slice"
        aria-hidden="true"
      >
        <circle cx="355" cy="22" r="58" fill={p.accent} opacity="0.65" />
        <circle cx="320" cy="108" r="46" fill={p.secondary} opacity="0.16" />
        <path
          d="M250 0 L325 0 L285 120 L210 120 Z"
          fill={p.primary}
          opacity="0.08"
        />
        <rect
          x="286"
          y="24"
          width="88"
          height="68"
          rx="10"
          fill="#FFFFFF"
          opacity="0.88"
          stroke={p.accent}
          strokeWidth="1.5"
        />
        {/* Crisp editorial lines inside miniature exam sheet */}
        <rect x="298" y="36" width="42" height="5" rx="2.5" fill={p.primary} opacity="0.85" />
        <rect x="298" y="48" width="64" height="3.5" rx="1.75" fill={p.secondary} opacity="0.45" />
        <rect x="298" y="57" width="54" height="3.5" rx="1.75" fill={p.secondary} opacity="0.45" />
        <rect x="298" y="66" width="60" height="3.5" rx="1.75" fill={p.secondary} opacity="0.35" />
        <circle cx="358" cy="77" r="6" fill={p.primary} opacity="0.9" />
      </svg>

      <div className="absolute inset-0 flex flex-col justify-between p-3.5">
        <div className="flex items-center gap-1.5">
          <span
            className="rounded-md bg-white/90 px-2 py-0.5 text-[11px] font-bold shadow-2xs"
            style={{ color: p.text }}
          >
            {category}
          </span>
          <span className="rounded-md bg-white/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
            {level}
          </span>
        </div>

        <div className="flex items-center gap-2 text-[11px] font-semibold" style={{ color: p.text }}>
          <span>{durationMin} phút</span>
          {hasAudio && (
            <span className="rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-bold shadow-2xs">
              Audio + Song ngữ
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

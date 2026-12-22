'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Swords,
  Trophy,
  Flame,
  Clock,
  Crown,
  ArrowRight,
  Sparkles,
  Headphones,
  Zap,
} from 'lucide-react';
import { useSiteTheme } from '@/context/ThemeContext';
import {
  getAcademicRank,
  getDefaultRewards,
  loadStudyRewards,
  StudyRewardsState,
} from '@/lib/study-rewards';

const ARENA_CHALLENGES = [
  {
    id: 'nec-sprint',
    tag: 'NEC · GOLD TIER',
    title: 'Đấu Trường Đội Tuyển Quốc Gia — An Giang V2',
    desc: 'Thử thách 180 phút toàn diện 4 kỹ năng với Audio gốc 29:33 và 105 câu hỏi phân hóa chuẩn NEC.',
    duration: '180 phút',
    reward: '+150 LP',
    href: '/exam/de-chon-dtqg-an-giang-2026-2027-vong-2',
    accent: 'amber',
    vip: true,
  },
  {
    id: 'ielts-speed',
    tag: 'IELTS · SAPPHIRE',
    title: 'Speed Reading — Texting the Television (Passage 3)',
    desc: 'Hoàn thành 13 câu Matching Headings, MCQ & Radio Matrix trong dưới 18 phút đạt chuẩn Band 8.5+.',
    duration: '20 phút',
    reward: '+80 LP',
    href: '/exam/ielts-reading-texting-the-television',
    accent: 'sky',
    vip: false,
  },
  {
    id: 'chuyen-sprint',
    tag: 'CHUYÊN ANH · EMERALD',
    title: 'Tốc Chiến Use of English & Sentence Transformation',
    desc: 'Bứt tốc ngữ pháp B2–C1, collocations ăn điểm và viết lại câu chuẩn Sở GD&ĐT TP.HCM.',
    duration: '35 phút',
    reward: '+60 LP',
    href: '/exam/chuyen-anh-tphcm',
    accent: 'emerald',
    vip: false,
  },
];

const LEADERBOARD_MOCK = [
  { rank: 1, name: 'Nguyễn Minh Khôi', school: 'PTNK · TP.HCM', lp: 2840, streak: 19, badge: 'Kiện Tướng C2' },
  { rank: 2, name: 'Trần Hà Linh', school: 'HN-Ams · Hà Nội', lp: 2510, streak: 14, badge: 'Kiện Tướng C2' },
  { rank: 3, name: 'Lê Quốc Bảo', school: 'Chuyên Thoại Ngọc Hầu', lp: 2190, streak: 12, badge: 'Đội Tuyển QG' },
  { rank: 4, name: 'Phạm Gia Hân', school: 'Chuyên Lê Hồng Phong', lp: 1860, streak: 9, badge: 'Đội Tuyển QG' },
  { rank: 5, name: 'Võ Hoàng Nam', school: 'IELTS Target 8.5', lp: 1420, streak: 7, badge: 'Học Giả C1' },
];

export default function ArenaPage() {
  const { isObsidian } = useSiteTheme();
  const [rewards, setRewards] = useState<StudyRewardsState>(getDefaultRewards);

  useEffect(() => {
    setRewards(loadStudyRewards());
  }, []);

  const rank = getAcademicRank(rewards.points);

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 lg:px-8 space-y-8">
      {/* Header */}
      <section
        className={`relative overflow-hidden rounded-3xl border p-6 sm:p-8 ${
          isObsidian
            ? 'border-indigo-400/25 bg-[#0D1426]/80 text-white backdrop-blur-xl'
            : 'border-indigo-200 bg-white text-slate-900 shadow-sm'
        }`}
      >
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-center">
          <div className="space-y-2.5 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/40 bg-amber-500/15 px-3 py-1 text-[11px] font-extrabold uppercase tracking-wider text-amber-300">
              <Swords className="h-3.5 w-3.5" />
              LexiPeak Academic Arena · Mùa Giải 2026–2027
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Đấu Trường Tốc Độ &amp; Bảng Xếp Hạng Học Thuật
            </h1>
            <p className={`text-sm leading-relaxed ${isObsidian ? 'text-slate-300' : 'text-slate-600'}`}>
              Thử sức với các phòng thi giới hạn thời gian chuẩn CD-IELTS &amp; HSG Quốc Gia để tích lũy LexiPoints (LP), duy trì chuỗi Streak và thăng hạng Kiện Tướng C2.
            </p>
          </div>

          <div
            className={`flex shrink-0 items-center gap-4 rounded-2xl border p-4 ${
              isObsidian
                ? 'border-white/10 bg-white/[0.04]'
                : 'border-slate-200 bg-slate-50'
            }`}
          >
            <div>
              <div className={`text-[10px] font-extrabold uppercase tracking-wider ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
                Học hàm của bạn
              </div>
              <div className="mt-0.5 flex items-center gap-1.5 text-base font-extrabold text-amber-400">
                <Trophy className="h-4 w-4" />
                {rank.title}
              </div>
              <div className={`mt-1 flex items-center gap-2 font-mono text-xs font-bold ${isObsidian ? 'text-indigo-300' : 'text-indigo-700'}`}>
                <span>✦ {rewards.points} LP</span>
                <span>·</span>
                <span className="inline-flex items-center gap-0.5 text-amber-400">
                  <Flame className="h-3.5 w-3.5 fill-amber-400" />
                  {rewards.streakDays} ngày
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Active Arena Challenges */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {ARENA_CHALLENGES.map((ch) => (
          <div
            key={ch.id}
            className={`book-card flex flex-col justify-between rounded-2xl border p-5 ${
              isObsidian
                ? 'border-white/12 bg-[#0D1426]/80 text-white backdrop-blur-md hover:border-indigo-400/50'
                : 'border-slate-200 bg-white text-slate-900 shadow-2xs hover:border-indigo-300'
            }`}
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span
                  className={`rounded-full px-2.5 py-0.5 font-mono text-[10px] font-extrabold ${
                    ch.accent === 'amber'
                      ? 'bg-amber-500/20 text-amber-300 ring-1 ring-amber-400/40'
                      : ch.accent === 'sky'
                      ? 'bg-sky-500/20 text-sky-300 ring-1 ring-sky-400/40'
                      : 'bg-emerald-500/20 text-emerald-300 ring-1 ring-emerald-400/40'
                  }`}
                >
                  {ch.tag}
                </span>
                <span className="inline-flex items-center gap-1 font-mono text-xs font-extrabold text-amber-400">
                  <Zap className="h-3.5 w-3.5" />
                  {ch.reward}
                </span>
              </div>
              <h2 className="text-base font-extrabold leading-snug">{ch.title}</h2>
              <p className={`text-xs leading-relaxed ${isObsidian ? 'text-slate-400' : 'text-slate-600'}`}>
                {ch.desc}
              </p>
            </div>

            <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
              <span className={`inline-flex items-center gap-1 text-xs font-semibold ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
                <Clock className="h-3.5 w-3.5" />
                {ch.duration}
              </span>
              <Link
                href={ch.href}
                className="inline-flex items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-1.5 text-xs font-extrabold text-white shadow-xs transition hover:bg-indigo-500"
              >
                {ch.vip ? <Crown className="h-3 w-3 text-amber-300" /> : <Sparkles className="h-3 w-3" />}
                Tham chiến
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        ))}
      </section>

      {/* Weekly Hall of Fame */}
      <section
        className={`rounded-2xl border p-5 sm:p-6 ${
          isObsidian
            ? 'border-white/12 bg-[#0D1426]/80 text-white backdrop-blur-md'
            : 'border-slate-200 bg-white text-slate-900 shadow-sm'
        }`}
      >
        <div className="flex items-center justify-between gap-2 pb-4 border-b border-white/10">
          <div className="flex items-center gap-2">
            <Trophy className="h-5 w-5 text-amber-400" />
            <h2 className="text-base font-extrabold">Bảng Vinh Danh Tuần Này</h2>
          </div>
          <span className={`inline-flex items-center gap-1 text-xs font-semibold ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
            <Headphones className="h-3.5 w-3.5 text-indigo-400" />
            Cập nhật theo LexiPoints (LP)
          </span>
        </div>

        <div className="mt-3 divide-y divide-white/10">
          {LEADERBOARD_MOCK.map((row) => (
            <div key={row.rank} className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm">
              <div className="flex items-center gap-3 min-w-0">
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-mono text-xs font-extrabold ${
                    row.rank === 1
                      ? 'bg-amber-400 text-slate-950'
                      : row.rank === 2
                      ? 'bg-slate-300 text-slate-950'
                      : row.rank === 3
                      ? 'bg-amber-700 text-white'
                      : isObsidian
                      ? 'bg-white/10 text-slate-300'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  #{row.rank}
                </span>
                <div className="min-w-0">
                  <div className="truncate font-extrabold">{row.name}</div>
                  <div className={`truncate text-[11px] ${isObsidian ? 'text-slate-400' : 'text-slate-500'}`}>
                    {row.school} · {row.badge}
                  </div>
                </div>
              </div>
              <div className="flex shrink-0 items-center gap-3 font-mono text-xs font-extrabold">
                <span className="text-amber-400">🔥 {row.streak}d</span>
                <span className={isObsidian ? 'text-indigo-300' : 'text-indigo-700'}>
                  {row.lp.toLocaleString('en-US')} LP
                </span>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}

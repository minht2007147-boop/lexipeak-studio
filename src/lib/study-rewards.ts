export interface StudyRewardsState {
  points: number;
  streakDays: number;
  lastActiveDate: string; // YYYY-MM-DD
  todayExamDone: boolean;
  todayVocabCount: number;
  todayWrongFixed: boolean;
}

export interface AcademicRankInfo {
  title: string;
  badgeColor: string;
  minPoints: number;
  nextRankTitle: string | null;
  nextRankPoints: number | null;
  progressPct: number;
}

const STORAGE_KEY = 'lexipeak_rewards_v1';
export const REWARDS_EVENT = 'lexipeak-rewards-updated';

const RANKS = [
  { title: 'Tân Binh', minPoints: 0, badgeColor: 'bg-slate-100 text-slate-700' },
  { title: 'Học Giả C1', minPoints: 250, badgeColor: 'bg-indigo-100 text-indigo-800' },
  { title: 'Đội Tuyển Quốc Gia', minPoints: 650, badgeColor: 'bg-emerald-100 text-emerald-800' },
  { title: 'Kiện Tướng C2', minPoints: 1200, badgeColor: 'bg-amber-100 text-amber-900' },
];

function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

function getYesterdayIso(): string {
  return new Date(Date.now() - 86400000).toISOString().slice(0, 10);
}

export function getDefaultRewards(): StudyRewardsState {
  return {
    points: 100, // Welcoming starter bonus
    streakDays: 1,
    lastActiveDate: getTodayIso(),
    todayExamDone: false,
    todayVocabCount: 0,
    todayWrongFixed: false,
  };
}

export function loadStudyRewards(): StudyRewardsState {
  if (typeof window === 'undefined') return getDefaultRewards();
  const today = getTodayIso();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const fresh = getDefaultRewards();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const parsed = JSON.parse(raw) as Partial<StudyRewardsState>;
    let streakDays = Number(parsed.streakDays) || 1;
    const lastActive = typeof parsed.lastActiveDate === 'string' ? parsed.lastActiveDate : today;
    const isSameDay = lastActive === today;

    if (!isSameDay) {
      if (lastActive === getYesterdayIso()) {
        streakDays += 1;
      } else {
        streakDays = 1;
      }
    }

    const normalized: StudyRewardsState = {
      points: Number.isFinite(parsed.points) ? Math.max(100, Number(parsed.points)) : 100,
      streakDays,
      lastActiveDate: today,
      todayExamDone: isSameDay ? Boolean(parsed.todayExamDone) : false,
      todayVocabCount: isSameDay ? Number(parsed.todayVocabCount) || 0 : 0,
      todayWrongFixed: isSameDay ? Boolean(parsed.todayWrongFixed) : false,
    };
    if (!isSameDay) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    }
    return normalized;
  } catch {
    return getDefaultRewards();
  }
}

export function awardStudyPoints(
  delta: number,
  reason: 'exam_submit' | 'vocab_review' | 'fix_wrong'
): StudyRewardsState {
  const current = loadStudyRewards();
  const next: StudyRewardsState = {
    ...current,
    points: current.points + Math.max(0, delta),
    lastActiveDate: getTodayIso(),
    todayExamDone: current.todayExamDone || reason === 'exam_submit',
    todayVocabCount: current.todayVocabCount + (reason === 'vocab_review' ? 1 : 0),
    todayWrongFixed: current.todayWrongFixed || reason === 'fix_wrong',
  };
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new CustomEvent(REWARDS_EVENT, { detail: next }));
    } catch {}
  }
  return next;
}

export function getAcademicRank(points: number): AcademicRankInfo {
  let idx = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (points >= RANKS[i].minPoints) idx = i;
  }
  const current = RANKS[idx];
  const next = RANKS[idx + 1] || null;
  const progressPct = next
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(((points - current.minPoints) / (next.minPoints - current.minPoints)) * 100)
        )
      )
    : 100;

  return {
    title: current.title,
    badgeColor: current.badgeColor,
    minPoints: current.minPoints,
    nextRankTitle: next ? next.title : null,
    nextRankPoints: next ? next.minPoints : null,
    progressPct,
  };
}

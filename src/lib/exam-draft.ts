import { ExamSessionMode } from '@/types/exam';

export const DRAFT_STORAGE_PREFIX = 'lexipeak_draft_';

export interface ExamDraft {
  slug: string;
  title: string;
  examMode: ExamSessionMode;
  answers: Record<string, unknown>;
  flaggedQuestions: Record<string, boolean>;
  activeSecIdx: number;
  activePartIdx: number;
  remainingSec: number;
  elapsedSec: number;
  answeredCount: number;
  totalCount: number;
  updatedAt: string;
}

export function saveExamDraft(draft: ExamDraft): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${DRAFT_STORAGE_PREFIX}${draft.slug}`, JSON.stringify(draft));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadExamDraft(slug: string): ExamDraft | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${DRAFT_STORAGE_PREFIX}${slug}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as ExamDraft;
    if (!parsed || parsed.slug !== slug || typeof parsed.answers !== 'object') {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function clearExamDraft(slug: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${DRAFT_STORAGE_PREFIX}${slug}`);
  } catch {
    // Ignore
  }
}

export function listAllExamDrafts(): ExamDraft[] {
  if (typeof window === 'undefined') return [];
  const drafts: ExamDraft[] = [];
  try {
    for (let i = 0; i < window.localStorage.length; i++) {
      const key = window.localStorage.key(i);
      if (!key || !key.startsWith(DRAFT_STORAGE_PREFIX)) continue;
      const raw = window.localStorage.getItem(key);
      if (!raw) continue;
      const parsed = JSON.parse(raw) as ExamDraft;
      if (parsed && typeof parsed.slug === 'string' && typeof parsed.title === 'string') {
        drafts.push(parsed);
      }
    }
  } catch {
    // Ignore
  }
  return drafts.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
}

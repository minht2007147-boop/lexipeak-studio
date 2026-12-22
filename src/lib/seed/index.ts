import { AN_GIANG_2026_VONG2_EXAM } from './an-giang-2026-vong2';
import { IELTS_R02_TEXTING_TV_EXAM } from './ielts-r02-texting-television';
import { STARTER_EXAMS, STARTER_VOCAB_CARDS } from './starter-catalog';
import { ExamContent, ExamSummary } from '@/types/exam';

export const ALL_SEED_EXAMS: ExamContent[] = [
  AN_GIANG_2026_VONG2_EXAM,
  IELTS_R02_TEXTING_TV_EXAM,
  ...STARTER_EXAMS,
];

export const ALL_SEED_SUMMARIES: ExamSummary[] = ALL_SEED_EXAMS.map((exam) => exam.summary);

export { AN_GIANG_2026_VONG2_EXAM, IELTS_R02_TEXTING_TV_EXAM, STARTER_EXAMS, STARTER_VOCAB_CARDS };

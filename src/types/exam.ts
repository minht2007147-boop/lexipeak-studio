export type VipPlanId = 'free' | 'sprint' | 'pro' | 'elite';
export type ExamAccess = 'free' | 'vip';
export type ExamFormatMode = 'standard' | 'full-exam';
export type ExamSessionMode = 'real' | 'practice';
export type ExamCategory = 'HSGQG (NEC)' | 'Chuyên Anh 10' | 'IELTS Academic' | 'Olympic 30/4';

export type QuestionType = 'mcq' | 'multi-select' | 'input' | 'error-correction' | 'writing';

export interface QuestionOption {
  label: string;
  text: string;
}

export interface ErrorCorrectionAnswer {
  line: number;
  mistake: string;
  corrections: string[];
}

export interface ExamQuestion {
  id: string;
  number: number;
  endNumber?: number; // e.g., 12 for Q11–12 multi-select, 15 for Q13–15 multi-select
  type: QuestionType;
  prompt: string;
  points: number;
  // mcq / multi-select
  options?: QuestionOption[];
  selectCount?: number; // for multi-select (e.g. 2 or 3)
  correctAnswer?: string; // primary display answer
  acceptedAnswers?: string[]; // e.g., ["NG", "F"] or ["demonise", "demonize"]
  // input constraints
  maxWords?: number;
  placeholder?: string;
  // writing fields
  minWords?: number;
  targetWordsLabel?: string;
  writingType?: 'table-report' | 'essay';
  rubricCriteria?: string[];
  sampleOutlineVi?: string;
  modelAnswer?: string;
  // post-submit explanation & hint
  hintVi?: string;
  explanationVi: string;
}

export interface BilingualScriptBlock {
  speaker?: string;
  en: string;
  vi: string;
}

export interface PopulationTableRow {
  rank: number;
  country2019: string;
  pop2019: string;
  country2100: string;
  pop2100: string;
}

export interface ExamPart {
  id: string;
  title: string;
  subtitle?: string;
  instructions: string;
  pointsLabel: string;
  listenRule?: 'once' | 'twice';
  audioStartHint?: string;
  // Left pane rich content
  passageTitle?: string;
  passageSource?: string;
  passageParagraphs?: string[];
  passage?: { label?: string; text?: string; sentences?: string[] }[];
  listOfHeadings?: { label: string; text: string }[];
  headingExamples?: { sectionLabel: string; headingLabel: string }[];
  companyLegend?: { label: string; name: string }[];
  numberedLines?: { lineNumber: number; text: string }[];
  exampleRow?: { no: string; line: string; mistake: string; correction: string };
  wordBox?: string[];
  sentenceChoices?: { label: string; text: string }[];
  missingParagraphs?: { label: string; text: string }[];
  summaryPassage?: string; // for Cloze / Summary completion displayed cleanly on Left or Right pane
  populationTable?: PopulationTableRow[];
  bilingualScript?: BilingualScriptBlock[];
  // For order-insensitive error-correction pool across the part (e.g. Q51–55)
  errorCorrectionPool?: ErrorCorrectionAnswer[];
  questions: ExamQuestion[];
}

export interface ExamSection {
  id: string;
  code: string; // e.g., "I", "II.1", "II.2", "III"
  title: string;
  pointsLabel: string;
  description?: string;
  audioUrl?: string;
  fallbackDriveUrl?: string;
  audioDurationLabel?: string;
  parts: ExamPart[];
}

export interface ExamSummary {
  slug: string;
  title: string;
  subtitle: string;
  category: ExamCategory;
  level: string;
  access: ExamAccess;
  mode: ExamFormatMode;
  featured: boolean;
  displayPriority?: number;
  isPublic: boolean;
  durationMin: number;
  questionCount: number;
  totalPoints: number;
  tags: string[];
  coverTheme: 'indigo' | 'amber' | 'emerald' | 'rose' | 'cyan' | 'slate';
  hasAudio: boolean;
  provinceOrSource: string;
  updatedAt: string;
}

export interface ExamContent {
  slug: string;
  summary: ExamSummary;
  examHeader?: {
    authority: string;
    examName: string;
    schoolYear: string;
    subject: string;
    examDate: string;
    notes: string[];
  };
  sections: ExamSection[];
}

export interface VocabCard {
  cardId: string;
  word: string;
  phonetic: string;
  partOfSpeech: string;
  level: 'C1' | 'C2';
  access: ExamAccess;
  isPublic: boolean;
  meaningVi: string;
  definitionEn: string;
  exampleEn: string;
  exampleVi: string;
  collocations: string[];
  synonyms: string[];
  topic: string;
}

export interface VocabProgress {
  progressId: string;
  ownerId: string;
  cardId: string;
  repetitions: number;
  easeFactor: number;
  intervalDays: number;
  nextReviewAt: string;
  lastQuality: number;
  updatedAt: string;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string;
  plan: VipPlanId;
  planExpiresAt: string | null;
  role: 'student' | 'admin';
  aiWritingUsedToday: number;
  aiWritingDate: string;
  studyDates: string[];
  createdAt: string;
  updatedAt: string;
}

export interface WritingCriterionScore {
  criterion: string;
  score: number;
  maxScore: number;
  commentVi: string;
}

export interface WritingEvaluation {
  questionId: string;
  wordCount: number;
  overallScore: number;
  maxScore: number;
  bandEquivalent: string;
  criteria: WritingCriterionScore[];
  strengthsVi: string[];
  improvementsVi: string[];
  upgradedSampleSentences: string[];
}

export interface GradedQuestionResult {
  questionId: string;
  number: number;
  endNumber?: number;
  type: QuestionType;
  earnedPoints: number;
  maxPoints: number;
  isCorrect: boolean;
  isPartial?: boolean;
  userAnswer: unknown;
  correctDisplay: string;
  explanationVi: string;
}

export interface ExamSubmission {
  submissionId: string;
  ownerId: string;
  userEmail: string;
  examSlug: string;
  examTitle: string;
  category: ExamCategory;
  examMode: ExamSessionMode;
  score: number;
  maxScore: number;
  objectiveScore: number;
  objectiveMaxScore: number;
  writingScore: number;
  writingMaxScore: number;
  correctCount: number;
  totalGradable: number;
  percentage: number;
  timeSpentSec: number;
  sectionScores: { sectionId: string; title: string; earned: number; max: number }[];
  writingEvaluations: WritingEvaluation[];
  createdAt: string;
}

export interface VipPin {
  code: string;
  plan: Exclude<VipPlanId, 'free'>;
  durationDays: number;
  status: 'active' | 'redeemed';
  createdBy: string;
  redeemedBy: string | null;
  redeemedEmail: string | null;
  createdAt: string;
  redeemedAt: string | null;
}

import { ExamPart, ExamQuestion } from '@/types/exam';

export interface InlineClozeGroup {
  kind: 'inline-cloze';
  id: string;
  title: string;
  paragraphs: string[];
  questionsByNumber: Record<number, ExamQuestion>;
  questions: ExamQuestion[];
  source: 'summary' | 'passage';
  wordBox?: string[];
}

export interface HeadingMatchingGroup {
  kind: 'heading-matching';
  id: string;
  title: string;
  listOfHeadings: { label: string; text: string }[];
  headingExamples?: { sectionLabel: string; headingLabel: string }[];
  romanOptions: string[];
  questions: ExamQuestion[];
}

export interface RadioMatrixGroup {
  kind: 'radio-matrix';
  id: string;
  title: string;
  optionLabels: string[];
  optionLegend: { label: string; text: string }[];
  companyLegend?: { label: string; name: string }[];
  questions: ExamQuestion[];
}

export interface ChipMatchingGroup {
  kind: 'chip-matching';
  id: string;
  title: string;
  poolTitle: string;
  exampleItem?: { label: string; text: string };
  choices: { label: string; text: string }[];
  questions: ExamQuestion[];
}

export interface ErrorCorrectionTableGroup {
  kind: 'error-correction-table';
  id: string;
  questions: ExamQuestion[];
}

export interface StandardQuestionGroup {
  kind: 'standard';
  id: string;
  questions: ExamQuestion[];
}

export type QuestionGroup =
  | InlineClozeGroup
  | HeadingMatchingGroup
  | RadioMatrixGroup
  | ChipMatchingGroup
  | ErrorCorrectionTableGroup
  | StandardQuestionGroup;

const BLANK_TOKEN_RE = /\((\d+)\)\s*_{3,}/g;
const ROMAN_RE = /^(i|ii|iii|iv|v|vi|vii|viii|ix|x|xi|xii)$/i;

function extractBlankNumbers(text: string): number[] {
  const nums: number[] = [];
  let m: RegExpExecArray | null;
  BLANK_TOKEN_RE.lastIndex = 0;
  while ((m = BLANK_TOKEN_RE.exec(text)) !== null) {
    nums.push(Number(m[1]));
  }
  return nums;
}

function optionsMatchIdentically(a: ExamQuestion, b: ExamQuestion): boolean {
  if (!a.options || !b.options) return false;
  if (a.options.length !== b.options.length) return false;
  for (let i = 0; i < a.options.length; i++) {
    if (a.options[i].label !== b.options[i].label) return false;
    if (a.options[i].text !== b.options[i].text) return false;
  }
  return true;
}

function isRomanHeadingQuestion(q: ExamQuestion): boolean {
  if (q.type !== 'mcq' || !q.options || q.options.length < 3) return false;
  return q.options.every((o) => ROMAN_RE.test(o.label.trim()));
}

function isMatrixEligible(q: ExamQuestion): boolean {
  if (q.type !== 'mcq' || !q.options) return false;
  if (q.options.length < 2 || q.options.length > 6) return false;
  return q.options.every((o) => o.label.trim().length <= 3);
}

/**
 * Classifies an ExamPart's questions into crisp CD-IELTS interactive groups:
 * - heading-matching: Matching Headings (i-ix) with shared List of Headings box & inline Roman-numeral table
 * - inline-cloze: summaryPassage or passageParagraphs containing (N) ______ blanks
 * - chip-matching: sentenceChoices / missingParagraphs drag-and-drop & click-to-place chips
 * - radio-matrix: 3+ consecutive MCQ questions with identical short option sets (T/F/NG, M/F/B, A-D, A-F)
 * - error-correction-table: consecutive Line/Mistake/Correction rows
 * - standard: clean flat MCQ, multi-select, standalone input, and writing questions
 */
export function buildPartQuestionGroups(
  part: ExamPart,
  retryOnlyIds?: Set<string> | null
): { groups: QuestionGroup[]; passageMovedToRight: boolean } {
  const consumedIds = new Set<string>();
  const inlineClozeGroups: InlineClozeGroup[] = [];
  let passageMovedToRight = false;

  const isVisible = (q: ExamQuestion) => !retryOnlyIds || retryOnlyIds.has(q.id);

  // 0. Check Matching Headings (listOfHeadings + Roman numeral options)
  const headingGroups: HeadingMatchingGroup[] = [];
  if (part.listOfHeadings && part.listOfHeadings.length > 0) {
    const headingQs = part.questions.filter((q) => isRomanHeadingQuestion(q));
    if (headingQs.length > 0) {
      headingQs.forEach((q) => consumedIds.add(q.id));
      const visibleHeadingQs = headingQs.filter(isVisible);
      if (visibleHeadingQs.length > 0) {
        headingGroups.push({
          kind: 'heading-matching',
          id: `headings-${part.id}`,
          title: `Questions ${headingQs[0].number}–${headingQs[headingQs.length - 1].number} · Matching Headings`,
          listOfHeadings: part.listOfHeadings,
          headingExamples: part.headingExamples,
          romanOptions: headingQs[0].options?.map((o) => o.label) || part.listOfHeadings.map((h) => h.label),
          questions: visibleHeadingQs,
        });
      }
    }
  }

  // 1. Check summaryPassage for inline blanks (Listening Part 4 Q26-35, Reading Part 4 Q95-100)
  if (part.summaryPassage) {
    const blanks = extractBlankNumbers(part.summaryPassage);
    if (blanks.length > 0) {
      const qMap: Record<number, ExamQuestion> = {};
      const matched: ExamQuestion[] = [];
      for (const q of part.questions) {
        if (q.type === 'input' && blanks.includes(q.number)) {
          qMap[q.number] = q;
          matched.push(q);
          consumedIds.add(q.id);
        }
      }
      if (matched.length > 0) {
        inlineClozeGroups.push({
          kind: 'inline-cloze',
          id: `cloze-summary-${part.id}`,
          title: 'Hoàn thành văn bản tóm tắt (Điền trực tiếp · Nhấn Enter để chuyển ô)',
          paragraphs: part.summaryPassage.split('\n\n').filter(Boolean),
          questionsByNumber: qMap,
          questions: matched,
          source: 'summary',
        });
      }
    }
  }

  // 2. Check passageParagraphs for inline blanks (Language Part 3 Q46-50, Reading Part 1 Q56-65)
  const remainingInputs = part.questions.filter((q) => q.type === 'input' && !consumedIds.has(q.id));
  if (remainingInputs.length >= 2 && part.passageParagraphs && part.passageParagraphs.length > 0) {
    const joined = part.passageParagraphs.join('\n\n');
    const blanks = extractBlankNumbers(joined);
    if (blanks.length >= 2) {
      const qMap: Record<number, ExamQuestion> = {};
      const matched: ExamQuestion[] = [];
      for (const q of remainingInputs) {
        if (blanks.includes(q.number)) {
          qMap[q.number] = q;
          matched.push(q);
          consumedIds.add(q.id);
        }
      }
      if (matched.length >= 2) {
        passageMovedToRight = true;
        inlineClozeGroups.push({
          kind: 'inline-cloze',
          id: `cloze-passage-${part.id}`,
          title: part.wordBox
            ? 'Điền dạng đúng của từ trong Word Box bên trái (Nhấn Enter để chuyển ô)'
            : 'Điền 1 từ phù hợp trực tiếp vào đoạn văn (Nhấn Enter để chuyển ô)',
          paragraphs: part.passageParagraphs,
          questionsByNumber: qMap,
          questions: matched,
          source: 'passage',
          wordBox: part.wordBox,
        });
      }
    }
  }

  // 3. Check Chip Matching (Sentence Rearrangement Q66-72 / Gapped Text Q101-105)
  const chipChoicesRaw = part.sentenceChoices || part.missingParagraphs;
  const chipMatchingGroups: ChipMatchingGroup[] = [];
  if (chipChoicesRaw && chipChoicesRaw.length > 0) {
    const mcqs = part.questions.filter((q) => q.type === 'mcq' && !consumedIds.has(q.id));
    if (mcqs.length > 0) {
      const exampleItem = chipChoicesRaw.find((c) => c.text.toLowerCase().includes('(example'));
      const pool = chipChoicesRaw.filter((c) => c !== exampleItem);
      const visibleMcqs = mcqs.filter(isVisible);
      if (visibleMcqs.length > 0) {
        mcqs.forEach((q) => consumedIds.add(q.id));
        chipMatchingGroups.push({
          kind: 'chip-matching',
          id: `chip-${part.id}`,
          title: part.sentenceChoices
            ? 'Sắp xếp câu A–H (Kéo thả hoặc bấm để đặt vào vị trí)'
            : 'Điền đoạn văn A–G (Kéo thả hoặc bấm để đặt vào chỗ trống)',
          poolTitle: part.sentenceChoices ? 'Danh sách câu cần sắp xếp' : 'Missing Paragraphs (có đoạn nhiễu)',
          exampleItem,
          choices: pool,
          questions: visibleMcqs,
        });
      } else {
        mcqs.forEach((q) => consumedIds.add(q.id));
      }
    }
  }

  // 4. Walk remaining questions in order, grouping radio-matrix and error-correction-table
  const orderedGroups: QuestionGroup[] = [];
  const remaining = part.questions.filter((q) => !consumedIds.has(q.id) && isVisible(q));

  let i = 0;
  while (i < remaining.length) {
    const q = remaining[i];

    // Error correction table run
    if (q.type === 'error-correction') {
      const run: ExamQuestion[] = [q];
      let j = i + 1;
      while (j < remaining.length && remaining[j].type === 'error-correction') {
        run.push(remaining[j]);
        j++;
      }
      orderedGroups.push({
        kind: 'error-correction-table',
        id: `ec-table-${part.id}-${i}`,
        questions: run,
      });
      i = j;
      continue;
    }

    // Blue-header radio matrix run (3+ consecutive identical short option sets)
    if (isMatrixEligible(q)) {
      const run: ExamQuestion[] = [q];
      let j = i + 1;
      while (
        j < remaining.length &&
        isMatrixEligible(remaining[j]) &&
        optionsMatchIdentically(q, remaining[j])
      ) {
        run.push(remaining[j]);
        j++;
      }
      if (run.length >= 3 && q.options) {
        const optLabels = q.options.map((o) => o.label);
        const matchesCompanyLegend =
          Boolean(part.companyLegend && part.companyLegend.length > 0) &&
          part.companyLegend!.every((c) => optLabels.includes(c.label));
        orderedGroups.push({
          kind: 'radio-matrix',
          id: `matrix-${part.id}-${q.number}`,
          title: `Questions ${run[0].number}–${run[run.length - 1].number}`,
          optionLabels: optLabels,
          optionLegend: q.options.map((o) => ({ label: o.label, text: o.text })),
          companyLegend: matchesCompanyLegend ? part.companyLegend : undefined,
          questions: run,
        });
        i = j;
        continue;
      }
    }

    // Standard group
    const stdRun: ExamQuestion[] = [q];
    let j = i + 1;
    while (j < remaining.length) {
      const nxt = remaining[j];
      if (nxt.type === 'error-correction') break;
      if (isMatrixEligible(nxt)) {
        let k = j + 1;
        let sameCount = 1;
        while (k < remaining.length && isMatrixEligible(remaining[k]) && optionsMatchIdentically(nxt, remaining[k])) {
          sameCount++;
          k++;
        }
        if (sameCount >= 3) break;
      }
      stdRun.push(nxt);
      j++;
    }
    orderedGroups.push({
      kind: 'standard',
      id: `std-${part.id}-${i}`,
      questions: stdRun,
    });
    i = j;
  }

  const finalGroups: QuestionGroup[] = [];
  const passageClozes = inlineClozeGroups.filter((g) => g.source === 'passage');
  const summaryClozes = inlineClozeGroups.filter((g) => g.source === 'summary');

  finalGroups.push(...headingGroups);
  finalGroups.push(...passageClozes);
  finalGroups.push(...chipMatchingGroups);
  finalGroups.push(...orderedGroups);
  for (const sc of summaryClozes) {
    if (!retryOnlyIds || sc.questions.some((q) => retryOnlyIds.has(q.id))) {
      finalGroups.push(sc);
    }
  }

  return { groups: finalGroups, passageMovedToRight };
}

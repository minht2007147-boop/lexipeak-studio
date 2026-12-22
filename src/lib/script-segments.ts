import { BilingualScriptBlock } from '@/types/exam';

export interface ScriptSegment {
  id: string;
  speaker?: string;
  startSec: number;
  endSec: number;
  textEn: string;
  textVi: string;
  questionRefs: number[];
}

export interface AudioChapterMarker {
  id: string;
  label: string;
  title: string;
  startSec: number;
}

export const AN_GIANG_AUDIO_CHAPTERS: AudioChapterMarker[] = [
  { id: 'listening-part-1', label: 'P1', title: 'Part 1 (00:00)', startSec: 0 },
  { id: 'listening-part-2', label: 'P2', title: 'Part 2 (08:16)', startSec: 496 },
  { id: 'listening-part-3', label: 'P3', title: 'Part 3 (14:41)', startSec: 881 },
  { id: 'listening-part-4', label: 'P4', title: 'Part 4 (19:21)', startSec: 1161 },
];

export function formatMmSs(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`;
}

export function parseTimeRangeFromHint(hint?: string): [number, number] | null {
  if (!hint) return null;
  const m = /(\d{1,2}):(\d{2})\s*[–-]\s*(\d{1,2}):(\d{2})/.exec(hint);
  if (!m) return null;
  const start = Number(m[1]) * 60 + Number(m[2]);
  const end = Number(m[3]) * 60 + Number(m[4]);
  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) return null;
  return [start, end];
}

export function extractQuestionRefs(text: string): number[] {
  const refs = new Set<number>();
  const re = /\[Q(\d+)(?:\s*[–-]\s*(\d+))?\]/gi;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const start = Number(m[1]);
    const end = m[2] ? Number(m[2]) : start;
    for (let n = start; n <= end && n <= start + 10; n++) {
      refs.add(n);
    }
  }
  return Array.from(refs).sort((a, b) => a - b);
}

/**
 * Calibrates BilingualScriptBlock[] into timestamped clickable segments across the part's time range.
 */
export function buildScriptSegments(
  partId: string,
  blocks: BilingualScriptBlock[] | undefined,
  audioStartHint?: string,
  fallbackDurationSec = 300
): ScriptSegment[] {
  if (!blocks || blocks.length === 0) return [];

  const parsedRange = parseTimeRangeFromHint(audioStartHint);
  const rangeStart = parsedRange ? parsedRange[0] : 0;
  const rangeEnd = parsedRange ? parsedRange[1] : rangeStart + fallbackDurationSec;
  const totalSpan = Math.max(10, rangeEnd - rangeStart);

  const weights = blocks.map((b) => Math.max(40, (b.en || '').length));
  const totalWeight = weights.reduce((a, b) => a + b, 0);

  let cursor = rangeStart;
  return blocks.map((blk, idx) => {
    const share = (weights[idx] / totalWeight) * totalSpan;
    const startSec = Math.round(cursor);
    const endSec = idx === blocks.length - 1 ? rangeEnd : Math.round(cursor + share);
    cursor += share;

    const refs = extractQuestionRefs(`${blk.en} ${blk.vi}`);
    return {
      id: `${partId}-seg-${idx}`,
      speaker: blk.speaker,
      startSec,
      endSec: Math.max(startSec + 4, endSec),
      textEn: blk.en,
      textVi: blk.vi,
      questionRefs: refs,
    };
  });
}

export function findSegmentForQuestion(
  segments: ScriptSegment[],
  questionNumber: number
): ScriptSegment | null {
  const exact = segments.find((s) => s.questionRefs.includes(questionNumber));
  return exact || segments[0] || null;
}

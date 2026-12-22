export interface ParsedExplanation {
  evidenceQuote: string | null;
  bodyText: string;
  paragraphRefLabel: string | null; // e.g. "A", "B", "2", "Line 4"
  paragraphIndex: number | null; // 0-based index for passageParagraphs
  lineNumber: number | null;
}

/**
 * Extracts structured verbatim evidence quote & passage/line jump target from explanationVi.
 */
export function parseStructuredExplanation(explanationVi: string): ParsedExplanation {
  const text = (explanationVi || '').trim();
  if (!text) {
    return {
      evidenceQuote: null,
      bodyText: '',
      paragraphRefLabel: null,
      paragraphIndex: null,
      lineNumber: null,
    };
  }

  // Extract first substantial English quote ("..." or “...”) >= 12 chars
  const quoteMatch = /[“"]([^”"]{12,260})[”"]/.exec(text);
  const evidenceQuote = quoteMatch ? quoteMatch[1].trim() : null;

  // Detect Section / Đoạn letter (A-G)
  let paragraphRefLabel: string | null = null;
  let paragraphIndex: number | null = null;
  let lineNumber: number | null = null;

  const secLetterMatch = /(?:Đoạn|Section|Paragraph)\s+([A-G])\b/i.exec(text);
  if (secLetterMatch) {
    const letter = secLetterMatch[1].toUpperCase();
    paragraphRefLabel = letter;
    paragraphIndex = letter.charCodeAt(0) - 65;
  } else {
    const paraNumMatch = /(?:Đoạn|Paragraph)\s+(\d{1,2})\b/i.exec(text);
    if (paraNumMatch) {
      const n = Number(paraNumMatch[1]);
      if (n >= 1 && n <= 15) {
        paragraphRefLabel = String(n);
        paragraphIndex = n - 1;
      }
    }
  }

  const lineMatch = /(?:Line|Dòng)\s+(\d{1,2})\b/i.exec(text);
  if (lineMatch) {
    lineNumber = Number(lineMatch[1]);
    if (!paragraphRefLabel) {
      paragraphRefLabel = `Dòng ${lineNumber}`;
    }
  }

  return {
    evidenceQuote,
    bodyText: text,
    paragraphRefLabel,
    paragraphIndex,
    lineNumber,
  };
}

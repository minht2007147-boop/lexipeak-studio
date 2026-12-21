import {
  ExamContent,
  ExamQuestion,
  GradedQuestionResult,
  WritingCriterionScore,
  WritingEvaluation,
} from '@/types/exam';

export function normalizeText(val: unknown): string {
  if (typeof val !== 'string') return '';
  return val
    .trim()
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/\s+/g, ' ');
}

export function countWords(text: string): number {
  const cleaned = text.trim();
  if (!cleaned) return 0;
  return cleaned.split(/\s+/).filter(Boolean).length;
}

export function sanitizeExamForTaking(exam: ExamContent): ExamContent {
  return {
    ...exam,
    sections: exam.sections.map((sec) => ({
      ...sec,
      parts: sec.parts.map((part) => ({
        ...part,
        bilingualScript: undefined,
        errorCorrectionPool: undefined,
        questions: part.questions.map((q) => ({
          ...q,
          correctAnswer: undefined,
          acceptedAnswers: undefined,
          explanationVi: '',
          modelAnswer: undefined,
        })),
      })),
    })),
  };
}

const ACADEMIC_CONNECTORS = [
  'overall',
  'consequently',
  'furthermore',
  'moreover',
  'nevertheless',
  'nonetheless',
  'conversely',
  'whereas',
  'while',
  'although',
  'notwithstanding',
  'proportionally',
  'respectively',
  'paradoxically',
  'specifically',
  'in contrast',
  'on the one hand',
  'on the other hand',
];

const C2_LEXICON = [
  'autonomy',
  'rehabilitation',
  'accountability',
  'proportionality',
  'jurisprudence',
  'demographic',
  'projection',
  'overtake',
  'surge',
  'contract',
  'disproportionate',
  'compelling',
  'integrity',
  'indispensable',
  'unprecedented',
  'obsolescence',
  'epistemological',
  'trajectory',
  'relegate',
  'stigma',
];

export function evaluateWritingSubmission(
  q: ExamQuestion,
  rawText: string,
  allowAiQuota: boolean
): WritingEvaluation {
  const text = typeof rawText === 'string' ? rawText.trim() : '';
  const wordCount = countWords(text);
  const maxScore = q.points;

  if (!text || wordCount < 15) {
    return {
      questionId: q.id,
      wordCount,
      overallScore: 0,
      maxScore,
      bandEquivalent: 'Chưa đủ dữ liệu chấm (< 15 từ)',
      criteria: [
        {
          criterion: 'Task Achievement / Content',
          score: 0,
          maxScore: Number((maxScore * 0.35).toFixed(2)),
          commentVi: 'Bài viết bỏ trống hoặc quá ngắn để đánh giá luận điểm.',
        },
        {
          criterion: 'Coherence & Cohesion',
          score: 0,
          maxScore: Number((maxScore * 0.25).toFixed(2)),
          commentVi: 'Cần triển khai đầy đủ bố cục Mở bài – Thân bài – Kết bài.',
        },
        {
          criterion: 'Lexical Resource (C1–C2)',
          score: 0,
          maxScore: Number((maxScore * 0.2).toFixed(2)),
          commentVi: 'Chưa có vốn từ học thuật để phân tích.',
        },
        {
          criterion: 'Grammatical Range & Accuracy',
          score: 0,
          maxScore: Number((maxScore * 0.2).toFixed(2)),
          commentVi: 'Chưa đủ câu hoàn chỉnh.',
        },
      ],
      strengthsVi: [],
      improvementsVi: [
        `Hãy viết tối thiểu ${q.minWords || 150} từ theo yêu cầu đề bài để nhận phân tích 4 tiêu chí chi tiết.`,
      ],
      upgradedSampleSentences: q.modelAnswer ? [q.modelAnswer.split('\n')[0]] : [],
    };
  }

  if (!allowAiQuota) {
    return {
      questionId: q.id,
      wordCount,
      overallScore: 0,
      maxScore,
      bandEquivalent: 'Đã hết 1 lượt AI Writing/ngày (Gói Free)',
      criteria: [],
      strengthsVi: [`Đã ghi nhận bài viết dài ${wordCount} từ của bạn.`],
      improvementsVi: [
        'Bạn đã sử dụng hết 01 lượt chấm AI Writing miễn phí hôm nay. Nâng cấp VIP Sprint / Pro / Elite để mở khóa chấm AI Writing 4 tiêu chí không giới hạn!',
      ],
      upgradedSampleSentences: [],
    };
  }

  const minWords = q.minWords || (q.writingType === 'table-report' ? 150 : 250);
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 20);
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 5);
  const lower = text.toLowerCase();

  const words = lower.match(/[a-z'-]+/g) || [];
  const uniqueRatio = words.length > 0 ? new Set(words).size / words.length : 0;
  const avgWordLen =
    words.length > 0 ? words.reduce((acc, w) => acc + w.length, 0) / words.length : 0;

  const connectorHits = ACADEMIC_CONNECTORS.filter((c) => lower.includes(c)).length;
  const c2Hits = C2_LEXICON.filter((w) => lower.includes(w)).length;
  const numberHits = (text.match(/\d[\d,.]*/g) || []).length;

  // Length fulfilment ratio (0.45 .. 1.0)
  let lengthFactor = Math.min(1, wordCount / minWords);
  if (q.writingType === 'table-report' && wordCount > 245) {
    // NEC Part 1 penalizes rambling far past 200 words slightly
    lengthFactor = Math.max(0.82, 1 - (wordCount - 240) * 0.002);
  }

  // 1. Task Achievement (35%)
  const taMax = maxScore * 0.35;
  let taRatio = 0.58 * lengthFactor + 0.18 * Math.min(1, paragraphs.length / 3);
  if (q.writingType === 'table-report') {
    taRatio += 0.22 * Math.min(1, numberHits / 6);
  } else {
    taRatio += 0.22 * Math.min(1, sentences.length / 11);
  }
  taRatio = Math.min(0.96, Math.max(0.35, taRatio));

  // 2. Coherence & Cohesion (25%)
  const ccMax = maxScore * 0.25;
  const ccRatio = Math.min(
    0.96,
    Math.max(
      0.4,
      0.45 + 0.28 * Math.min(1, paragraphs.length / (q.writingType === 'table-report' ? 3 : 4)) + 0.25 * Math.min(1, connectorHits / 4)
    )
  );

  // 3. Lexical Resource (20%)
  const lrMax = maxScore * 0.2;
  const lrRatio = Math.min(
    0.96,
    Math.max(
      0.42,
      0.38 +
        0.25 * Math.min(1, uniqueRatio / 0.58) +
        0.17 * Math.min(1, Math.max(0, (avgWordLen - 4.3) / 1.4)) +
        0.18 * Math.min(1, c2Hits / 4)
    )
  );

  // 4. Grammatical Range & Accuracy (20%)
  const avgSentWords = sentences.length > 0 ? wordCount / sentences.length : wordCount;
  const complexPunctHits = (text.match(/[;—–:,]/g) || []).length;
  const graMax = maxScore * 0.2;
  const graRatio = Math.min(
    0.95,
    Math.max(
      0.42,
      0.46 +
        0.26 * (avgSentWords >= 14 && avgSentWords <= 28 ? 1 : 0.65) +
        0.24 * Math.min(1, complexPunctHits / 6)
    )
  );

  const criteria: WritingCriterionScore[] = [
    {
      criterion:
        q.writingType === 'table-report'
          ? 'Task Achievement & Data Comparisons'
          : 'Task Response & Critical Argumentation',
      score: Number((taMax * taRatio).toFixed(2)),
      maxScore: Number(taMax.toFixed(2)),
      commentVi:
        wordCount >= minWords
          ? q.writingType === 'table-report'
            ? `Độ dài đạt chuẩn (${wordCount} từ), có trích xuất ${numberHits} mốc số liệu so sánh.`
            : `Độ dài tốt (${wordCount} từ), phát triển luận điểm rõ ràng qua ${paragraphs.length} đoạn.`
          : `Độ dài hiện tại (${wordCount} từ) chưa đạt ngưỡng khuyến nghị ${minWords} từ của đề thi.`,
    },
    {
      criterion: 'Coherence & Structural Organisation',
      score: Number((ccMax * ccRatio).toFixed(2)),
      maxScore: Number(ccMax.toFixed(2)),
      commentVi:
        paragraphs.length >= 3
          ? `Phân đoạn học thuật mạch lạc (${paragraphs.length} đoạn), vận dụng ${connectorHits} phép liên kết chuyển ý.`
          : 'Nên tách đoạn rõ ràng hơn (Mở bài, Tổng quan/Thân bài từng luận điểm, Kết bài).',
    },
    {
      criterion: 'Lexical Resource (Academic C1–C2)',
      score: Number((lrMax * lrRatio).toFixed(2)),
      maxScore: Number(lrMax.toFixed(2)),
      commentVi: `Độ đa dạng từ vựng ${(uniqueRatio * 100).toFixed(0)}%, ghi nhận ${c2Hits} từ khóa học thuật C1–C2 nâng cao.`,
    },
    {
      criterion: 'Grammatical Range & Accuracy',
      score: Number((graMax * graRatio).toFixed(2)),
      maxScore: Number(graMax.toFixed(2)),
      commentVi: `Độ dài câu trung bình ${avgSentWords.toFixed(1)} từ/câu; kết hợp mệnh đề phụ thuộc và dấu câu học thuật ổn định.`,
    },
  ];

  const overallScore = Number(
    criteria.reduce((acc, c) => acc + c.score, 0).toFixed(2)
  );
  const overallRatio = overallScore / maxScore;
  const ieltsBand = (Math.round((5.0 + overallRatio * 4.0) * 2) / 2).toFixed(1);

  const strengthsVi: string[] = [];
  const improvementsVi: string[] = [];

  if (wordCount >= minWords) {
    strengthsVi.push(`Đáp ứng tốt yêu cầu độ dài (${wordCount} từ / mục tiêu ${q.targetWordsLabel || `${minWords}+ từ`}).`);
  } else {
    improvementsVi.push(`Bổ sung thêm khoảng ${minWords - wordCount} từ để triển khai trọn vẹn dẫn chứng học thuật.`);
  }

  if (connectorHits >= 2) {
    strengthsVi.push('Sử dụng hiệu quả các từ nối học thuật (discourse markers) tạo mạch lập luận chặt chẽ.');
  } else {
    improvementsVi.push('Tăng cường các liên từ chuyển tầng lập luận như "Conversely", "Notwithstanding", "Consequently".');
  }

  if (q.writingType === 'table-report' && numberHits < 4) {
    improvementsVi.push('Cần trích dẫn cụ thể hơn các cặp số liệu đối chiếu năm 2019 và 2100 để củng cố nhận định Overview.');
  } else if (c2Hits >= 2) {
    strengthsVi.push('Vận dụng chính xác các thuật ngữ C1–C2 sát chủ đề của đề thi.');
  } else {
    improvementsVi.push('Nâng cấp các động từ/tính từ thông dụng sang collocations C1–C2 (xem Bài mẫu tham khảo bên dưới).');
  }

  const modelSentences = q.modelAnswer
    ? q.modelAnswer
        .split(/(?<=[.!?])\s+/)
        .filter((s) => s.length > 45)
        .slice(0, 2)
    : [];

  return {
    questionId: q.id,
    wordCount,
    overallScore,
    maxScore,
    bandEquivalent: `IELTS Equivalent ~ Band ${ieltsBand} (${Math.round(overallRatio * 100)}% NEC Rubric)`,
    criteria,
    strengthsVi,
    improvementsVi,
    upgradedSampleSentences: modelSentences,
  };
}

export function gradeFullExamSubmission(
  exam: ExamContent,
  userAnswers: Record<string, unknown>,
  allowAiQuota: boolean
): {
  results: Record<string, GradedQuestionResult>;
  writingEvaluations: WritingEvaluation[];
  objectiveScore: number;
  objectiveMaxScore: number;
  writingScore: number;
  writingMaxScore: number;
  totalScore: number;
  maxScore: number;
  correctCount: number;
  totalGradable: number;
  sectionScores: { sectionId: string; title: string; earned: number; max: number }[];
  usedAiWriting: boolean;
} {
  const results: Record<string, GradedQuestionResult> = {};
  const writingEvaluations: WritingEvaluation[] = [];
  const sectionScores: { sectionId: string; title: string; earned: number; max: number }[] = [];

  let objectiveScore = 0;
  let objectiveMaxScore = 0;
  let writingScore = 0;
  let writingMaxScore = 0;
  let correctCount = 0;
  let totalGradable = 0;
  let usedAiWriting = false;

  for (const section of exam.sections) {
    let secEarned = 0;
    let secMax = 0;

    for (const part of section.parts) {
      // Track matched pool indices for order-insensitive error-correction (e.g., Q51-55)
      const usedErrorPoolIndices = new Set<number>();

      for (const q of part.questions) {
        const rawAns = userAnswers[q.id];
        secMax += q.points;

        if (q.type === 'mcq') {
          totalGradable += 1;
          objectiveMaxScore += q.points;
          const userVal = normalizeText(rawAns).toUpperCase();
          const accepted = (q.acceptedAnswers || (q.correctAnswer ? [q.correctAnswer] : [])).map((a) =>
            a.trim().toUpperCase()
          );
          const isCorrect = Boolean(userVal && accepted.includes(userVal));
          const earned = isCorrect ? q.points : 0;

          if (isCorrect) correctCount += 1;
          objectiveScore += earned;
          secEarned += earned;

          results[q.id] = {
            questionId: q.id,
            number: q.number,
            type: q.type,
            earnedPoints: Number(earned.toFixed(3)),
            maxPoints: q.points,
            isCorrect,
            userAnswer: rawAns ?? '',
            correctDisplay: q.correctAnswer || accepted.join(' / '),
            explanationVi: q.explanationVi,
          };
        } else if (q.type === 'multi-select') {
          const selectCount = q.selectCount || 2;
          totalGradable += selectCount;
          objectiveMaxScore += q.points;

          const pickedRaw = Array.isArray(rawAns) ? rawAns : [];
          const uniquePicked = Array.from(
            new Set(pickedRaw.map((x) => normalizeText(x).toUpperCase()).filter(Boolean))
          ).slice(0, selectCount);

          const acceptedSet = new Set(
            (q.acceptedAnswers || []).map((a) => a.trim().toUpperCase())
          );
          const perItemPoint = q.points / selectCount;
          let hits = 0;
          for (const item of uniquePicked) {
            if (acceptedSet.has(item)) hits += 1;
          }

          correctCount += hits;
          const earned = Number((hits * perItemPoint).toFixed(3));
          objectiveScore += earned;
          secEarned += earned;

          results[q.id] = {
            questionId: q.id,
            number: q.number,
            endNumber: q.endNumber,
            type: q.type,
            earnedPoints: earned,
            maxPoints: q.points,
            isCorrect: hits === selectCount,
            isPartial: hits > 0 && hits < selectCount,
            userAnswer: uniquePicked,
            correctDisplay: q.correctAnswer || Array.from(acceptedSet).join(', '),
            explanationVi: q.explanationVi,
          };
        } else if (q.type === 'input') {
          totalGradable += 1;
          objectiveMaxScore += q.points;

          const cleaned = normalizeText(rawAns);
          const wordCount = countWords(cleaned);
          const withinWordLimit = !q.maxWords || wordCount <= q.maxWords;
          const accepted = (q.acceptedAnswers || (q.correctAnswer ? [q.correctAnswer] : [])).map((a) =>
            normalizeText(a)
          );

          const isCorrect = Boolean(cleaned && withinWordLimit && accepted.includes(cleaned));
          const earned = isCorrect ? q.points : 0;

          if (isCorrect) correctCount += 1;
          objectiveScore += earned;
          secEarned += earned;

          results[q.id] = {
            questionId: q.id,
            number: q.number,
            type: q.type,
            earnedPoints: Number(earned.toFixed(3)),
            maxPoints: q.points,
            isCorrect,
            userAnswer: rawAns ?? '',
            correctDisplay: q.correctAnswer || accepted.join(' / '),
            explanationVi: q.explanationVi,
          };
        } else if (q.type === 'error-correction') {
          totalGradable += 1;
          objectiveMaxScore += q.points;

          const obj =
            rawAns && typeof rawAns === 'object'
              ? (rawAns as { line?: string | number; mistake?: string; correction?: string })
              : {};
          const userLine = Number(String(obj.line || '').trim());
          const userMistake = normalizeText(obj.mistake || '');
          const userCorrection = normalizeText(obj.correction || '');

          const pool = part.errorCorrectionPool || [];
          let matchedIdx = -1;

          if (userMistake) {
            matchedIdx = pool.findIndex((item, idx) => {
              if (usedErrorPoolIndices.has(idx)) return false;
              const mistakeMatch = normalizeText(item.mistake) === userMistake;
              if (!mistakeMatch) return false;
              // If student provided line number, check line match; if omitted, still match unique mistake word
              if (!Number.isNaN(userLine) && userLine > 0) {
                return item.line === userLine;
              }
              return true;
            });
          }

          let earned = 0;
          let matchedPoolDisplay = q.correctAnswer || '';

          if (matchedIdx !== -1) {
            usedErrorPoolIndices.add(matchedIdx);
            const matchedItem = pool[matchedIdx];
            // 0.1 pt (half) for finding the genuine mistake
            earned = q.points / 2;
            const corrAccepted = matchedItem.corrections.map((c) => normalizeText(c));
            if (userCorrection && corrAccepted.includes(userCorrection)) {
              earned = q.points;
            }
            matchedPoolDisplay = `Line ${matchedItem.line}: ${matchedItem.mistake} → ${matchedItem.corrections.join(' / ')}`;
          }

          const isFull = Math.abs(earned - q.points) < 1e-6;
          const isPartial = earned > 0 && !isFull;
          if (isFull) correctCount += 1;

          objectiveScore += earned;
          secEarned += earned;

          results[q.id] = {
            questionId: q.id,
            number: q.number,
            type: q.type,
            earnedPoints: Number(earned.toFixed(3)),
            maxPoints: q.points,
            isCorrect: isFull,
            isPartial,
            userAnswer: obj,
            correctDisplay: matchedPoolDisplay,
            explanationVi: q.explanationVi,
          };
        } else if (q.type === 'writing') {
          writingMaxScore += q.points;
          const text = typeof rawAns === 'string' ? rawAns : '';
          if (countWords(text) >= 15 && allowAiQuota) {
            usedAiWriting = true;
          }
          const evalReport = evaluateWritingSubmission(q, text, allowAiQuota);
          writingEvaluations.push(evalReport);
          writingScore += evalReport.overallScore;
          secEarned += evalReport.overallScore;

          results[q.id] = {
            questionId: q.id,
            number: q.number,
            type: q.type,
            earnedPoints: evalReport.overallScore,
            maxPoints: q.points,
            isCorrect: evalReport.overallScore >= q.points * 0.7,
            isPartial: evalReport.overallScore > 0 && evalReport.overallScore < q.points * 0.7,
            userAnswer: text,
            correctDisplay: evalReport.bandEquivalent,
            explanationVi: q.explanationVi,
          };
        }
      }
    }

    sectionScores.push({
      sectionId: section.id,
      title: section.title,
      earned: Number(secEarned.toFixed(2)),
      max: Number(secMax.toFixed(2)),
    });
  }

  const totalScore = Number((objectiveScore + writingScore).toFixed(2));
  const maxScore = Number((objectiveMaxScore + writingMaxScore).toFixed(2));

  return {
    results,
    writingEvaluations,
    objectiveScore: Number(objectiveScore.toFixed(2)),
    objectiveMaxScore: Number(objectiveMaxScore.toFixed(2)),
    writingScore: Number(writingScore.toFixed(2)),
    writingMaxScore: Number(writingMaxScore.toFixed(2)),
    totalScore,
    maxScore,
    correctCount,
    totalGradable,
    sectionScores,
    usedAiWriting,
  };
}

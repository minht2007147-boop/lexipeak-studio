import { NextResponse } from 'next/server';
import {
  adminDb,
  ensureCatalogSeeded,
  getOrCreateServerUserProfile,
  isPlanActiveVip,
  verifyBearerToken,
} from '@/lib/firebase-admin';
import { ALL_SEED_EXAMS } from '@/lib/seed';
import { gradeFullExamSubmission } from '@/lib/grading';
import { ExamContent, ExamSessionMode, ExamSubmission } from '@/types/exam';

export async function POST(req: Request) {
  await ensureCatalogSeeded();

  const caller = await verifyBearerToken(req);
  if (!caller) {
    return NextResponse.json(
      { error: 'Vui lòng đăng nhập tài khoản Google để chấm điểm và lưu kết quả vào hệ thống.' },
      { status: 401 }
    );
  }

  const body = await req.json();
  const slug = String(body.examSlug || '').trim();
  const examMode: ExamSessionMode = body.examMode === 'practice' ? 'practice' : 'real';
  const timeSpentSec = Math.max(0, Number(body.timeSpentSec || 0));
  const answers = (body.answers && typeof body.answers === 'object' ? body.answers : {}) as Record<
    string,
    unknown
  >;

  let exam: ExamContent | null = null;
  const snap = await adminDb.collection('exam_contents').doc(slug).get();
  if (snap.exists) {
    exam = snap.data() as ExamContent;
  } else {
    exam = ALL_SEED_EXAMS.find((e) => e.slug === slug) || null;
  }

  if (!exam) {
    return NextResponse.json({ error: 'Không tìm thấy đề thi.' }, { status: 404 });
  }

  const profile = await getOrCreateServerUserProfile(caller);
  const hasVip = caller.isAdmin || isPlanActiveVip(profile.plan, profile.planExpiresAt);

  if (exam.summary.access === 'vip' && !hasVip) {
    return NextResponse.json(
      { error: 'Đề thi này yêu cầu gói VIP hợp lệ để chấm điểm và xem đáp án.' },
      { status: 403 }
    );
  }

  const nowIso = new Date().toISOString();
  const todayKey = nowIso.slice(0, 10);
  const usedToday = profile.aiWritingDate === todayKey ? profile.aiWritingUsedToday || 0 : 0;

  const allowAiQuota =
    caller.isAdmin ||
    profile.plan === 'pro' ||
    profile.plan === 'elite' ||
    (profile.plan === 'sprint' && usedToday < 20) ||
    (profile.plan === 'free' && usedToday < 1);

  const graded = gradeFullExamSubmission(exam, answers, allowAiQuota);
  const percentage =
    graded.maxScore > 0 ? Math.round((graded.totalScore / graded.maxScore) * 100) : 0;

  const submissionRef = adminDb.collection('submissions').doc();
  const submissionRecord: ExamSubmission = {
    submissionId: submissionRef.id,
    ownerId: caller.uid,
    userEmail: caller.email,
    examSlug: exam.slug,
    examTitle: exam.summary.title,
    category: exam.summary.category,
    examMode,
    score: graded.totalScore,
    maxScore: graded.maxScore,
    objectiveScore: graded.objectiveScore,
    objectiveMaxScore: graded.objectiveMaxScore,
    writingScore: graded.writingScore,
    writingMaxScore: graded.writingMaxScore,
    correctCount: graded.correctCount,
    totalGradable: graded.totalGradable,
    percentage,
    timeSpentSec,
    sectionScores: graded.sectionScores,
    writingEvaluations: graded.writingEvaluations,
    createdAt: nowIso,
  };

  await submissionRef.set(submissionRecord);

  // Update user's active studyDates & daily AI writing counter
  const nextStudyDates = Array.from(new Set([...(profile.studyDates || []), todayKey])).slice(-120);
  await adminDb
    .collection('users')
    .doc(caller.uid)
    .update({
      studyDates: nextStudyDates,
      aiWritingDate: todayKey,
      aiWritingUsedToday: graded.usedAiWriting ? usedToday + 1 : usedToday,
      updatedAt: nowIso,
    });

  // Unlock full post-submit scripts, model answers, and explanations
  const postSubmitScripts: Record<string, ExamContent['sections'][number]['parts'][number]['bilingualScript']> = {};
  const modelAnswers: Record<string, string | undefined> = {};

  for (const sec of exam.sections) {
    for (const p of sec.parts) {
      if (p.bilingualScript) {
        postSubmitScripts[p.id] = p.bilingualScript;
      }
      for (const q of p.questions) {
        if (q.modelAnswer) {
          modelAnswers[q.id] = q.modelAnswer;
        }
      }
    }
  }

  return NextResponse.json({
    submission: submissionRecord,
    results: graded.results,
    postSubmitScripts,
    modelAnswers,
  });
}

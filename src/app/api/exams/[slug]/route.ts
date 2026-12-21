import { NextResponse } from 'next/server';
import {
  adminDb,
  ensureCatalogSeeded,
  getOrCreateServerUserProfile,
  isPlanActiveVip,
  verifyBearerToken,
} from '@/lib/firebase-admin';
import { ALL_SEED_EXAMS } from '@/lib/seed';
import { sanitizeExamForTaking } from '@/lib/grading';
import { ExamContent } from '@/types/exam';

export async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  await ensureCatalogSeeded();

  let exam: ExamContent | null = null;
  try {
    const snap = await adminDb.collection('exam_contents').doc(slug).get();
    if (snap.exists) {
      exam = snap.data() as ExamContent;
    }
  } catch (err) {
    console.warn('Firestore exam_contents read fallback:', err);
  }

  if (!exam) {
    exam = ALL_SEED_EXAMS.find((e) => e.slug === slug) || null;
  }

  if (!exam) {
    return NextResponse.json({ error: 'Không tìm thấy đề thi này.' }, { status: 404 });
  }

  // Strict server-side VIP gate: never leak VIP passages, questions, answers, or scripts to Free/unauth callers
  if (exam.summary.access === 'vip') {
    const caller = await verifyBearerToken(req);
    if (!caller) {
      return NextResponse.json(
        {
          locked: true,
          reason: 'AUTH_REQUIRED',
          summary: exam.summary,
          examHeader: exam.examHeader,
          sectionOutline: exam.sections.map((s) => ({
            id: s.id,
            code: s.code,
            title: s.title,
            pointsLabel: s.pointsLabel,
            partCount: s.parts.length,
          })),
        },
        { status: 403 }
      );
    }

    const profile = await getOrCreateServerUserProfile(caller);
    const hasVipAccess = caller.isAdmin || isPlanActiveVip(profile.plan, profile.planExpiresAt);

    if (!hasVipAccess) {
      return NextResponse.json(
        {
          locked: true,
          reason: 'VIP_REQUIRED',
          summary: exam.summary,
          examHeader: exam.examHeader,
          sectionOutline: exam.sections.map((s) => ({
            id: s.id,
            code: s.code,
            title: s.title,
            pointsLabel: s.pointsLabel,
            partCount: s.parts.length,
          })),
        },
        { status: 403 }
      );
    }
  }

  // Authorized: return exam content with answer keys, explanations, and transcripts stripped until submission
  const safeExam = sanitizeExamForTaking(exam);
  return NextResponse.json({ locked: false, exam: safeExam });
}

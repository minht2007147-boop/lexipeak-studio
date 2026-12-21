import { NextResponse } from 'next/server';
import { adminDb, ensureCatalogSeeded } from '@/lib/firebase-admin';
import { ALL_SEED_SUMMARIES } from '@/lib/seed';
import { ExamSummary } from '@/types/exam';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    await ensureCatalogSeeded();
    const snap = await adminDb.collection('exams').where('isPublic', '==', true).limit(100).get();
    if (snap.empty) {
      return NextResponse.json({ exams: ALL_SEED_SUMMARIES });
    }
    const exams = snap.docs.map((d) => d.data() as ExamSummary);
    exams.sort((a, b) => {
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      return b.durationMin - a.durationMin;
    });
    return NextResponse.json({ exams });
  } catch (err) {
    console.error('GET /api/catalog fallback:', err);
    return NextResponse.json({ exams: ALL_SEED_SUMMARIES });
  }
}

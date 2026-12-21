import { NextResponse } from 'next/server';
import {
  adminDb,
  ensureCatalogSeeded,
  verifyBearerToken,
} from '@/lib/firebase-admin';
import { ALL_SEED_EXAMS, STARTER_VOCAB_CARDS } from '@/lib/seed';
import { ExamAccess, ExamContent, ExamSummary } from '@/types/exam';

async function requireAdmin(req: Request) {
  const caller = await verifyBearerToken(req);
  if (!caller || !caller.isAdmin) {
    return null;
  }
  return caller;
}

export async function GET(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden — Admin only.' }, { status: 403 });
  }
  await ensureCatalogSeeded();
  const snap = await adminDb.collection('exams').limit(200).get();
  const exams = snap.docs.map((d) => d.data() as ExamSummary);
  exams.sort((a, b) => (a.featured === b.featured ? 0 : a.featured ? -1 : 1));
  return NextResponse.json({ exams });
}

export async function POST(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden — Admin only.' }, { status: 403 });
  }

  const body = await req.json();

  // Re-sync default seed catalog action
  if (body.action === 'reseed') {
    const batch = adminDb.batch();
    for (const exam of ALL_SEED_EXAMS) {
      batch.set(adminDb.collection('exams').doc(exam.slug), exam.summary, { merge: true });
      batch.set(adminDb.collection('exam_contents').doc(exam.slug), exam, { merge: true });
    }
    for (const card of STARTER_VOCAB_CARDS) {
      batch.set(adminDb.collection('vocab_cards').doc(card.cardId), card, { merge: true });
    }
    await batch.commit();
    return NextResponse.json({ ok: true, message: 'Đã đồng bộ lại 7 đề gốc & 12 thẻ từ vựng.' });
  }

  // One-Click JSON Importer (supports both standard & full-exam schemas)
  const payload = body.exam as ExamContent;
  if (!payload || !payload.slug || !payload.summary || !Array.isArray(payload.sections)) {
    return NextResponse.json(
      {
        error:
          'JSON không hợp lệ: Cần có đủ các trường "slug", "summary" và mảng "sections" (hỗ trợ cả mode "standard" lẫn "full-exam").',
      },
      { status: 400 }
    );
  }

  const cleanSlug = payload.slug
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-');

  const nowIso = new Date().toISOString();
  const summary: ExamSummary = {
    ...payload.summary,
    slug: cleanSlug,
    mode: payload.summary.mode === 'full-exam' ? 'full-exam' : 'standard',
    access: payload.summary.access === 'vip' ? 'vip' : 'free',
    isPublic: payload.summary.isPublic !== false,
    featured: Boolean(payload.summary.featured),
    updatedAt: nowIso,
  };

  const fullDoc: ExamContent = {
    ...payload,
    slug: cleanSlug,
    summary,
  };

  await Promise.all([
    adminDb.collection('exams').doc(cleanSlug).set(summary),
    adminDb.collection('exam_contents').doc(cleanSlug).set(fullDoc),
  ]);

  return NextResponse.json({ ok: true, summary });
}

export async function PATCH(req: Request) {
  const admin = await requireAdmin(req);
  if (!admin) {
    return NextResponse.json({ error: 'Forbidden — Admin only.' }, { status: 403 });
  }

  const body = await req.json();
  const slug = String(body.slug || '').trim();
  if (!slug) {
    return NextResponse.json({ error: 'Missing exam slug.' }, { status: 400 });
  }

  const updates: Partial<ExamSummary> = { updatedAt: new Date().toISOString() };
  if (body.access === 'free' || body.access === 'vip') {
    updates.access = body.access as ExamAccess;
  }
  if (typeof body.featured === 'boolean') {
    updates.featured = body.featured;
  }

  await adminDb.collection('exams').doc(slug).set(updates, { merge: true });

  const contentRef = adminDb.collection('exam_contents').doc(slug);
  const contentSnap = await contentRef.get();
  if (contentSnap.exists) {
    const existing = contentSnap.data() as ExamContent;
    await contentRef.set(
      {
        ...existing,
        summary: {
          ...existing.summary,
          ...updates,
        },
      },
      { merge: true }
    );
  }

  return NextResponse.json({ ok: true });
}

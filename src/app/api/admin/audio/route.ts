import { NextResponse } from 'next/server';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { adminDb, verifyBearerToken } from '@/lib/firebase-admin';
import { ExamContent } from '@/types/exam';

export async function POST(req: Request) {
  const caller = await verifyBearerToken(req);
  if (!caller || !caller.isAdmin) {
    return NextResponse.json({ error: 'Forbidden — Admin only.' }, { status: 403 });
  }

  const formData = await req.formData();
  const file = formData.get('audio') as File | null;
  const attachExamSlug = String(formData.get('examSlug') || '').trim();

  if (!file) {
    return NextResponse.json({ error: 'Vui lòng chọn file MP3 cần tải lên.' }, { status: 400 });
  }

  const safeBaseName = file.name
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '');
  const finalName = safeBaseName.endsWith('.mp3') ? safeBaseName : `${safeBaseName}.mp3`;

  const audioDir = path.join(process.cwd(), 'public', 'audio');
  await mkdir(audioDir, { recursive: true });

  const buffer = Buffer.from(await file.arrayBuffer());
  const destPath = path.join(audioDir, finalName);
  await writeFile(destPath, buffer);

  const publicUrl = `/audio/${finalName}`;

  if (attachExamSlug) {
    const contentRef = adminDb.collection('exam_contents').doc(attachExamSlug);
    const snap = await contentRef.get();
    if (snap.exists) {
      const content = snap.data() as ExamContent;
      const updatedSections = content.sections.map((sec, idx) =>
        idx === 0 ? { ...sec, audioUrl: publicUrl } : sec
      );
      const updatedSummary = {
        ...content.summary,
        hasAudio: true,
        updatedAt: new Date().toISOString(),
      };
      await Promise.all([
        adminDb.collection('exams').doc(attachExamSlug).set(updatedSummary, { merge: true }),
        contentRef.set(
          {
            ...content,
            summary: updatedSummary,
            sections: updatedSections,
          },
          { merge: true }
        ),
      ]);
    }
  }

  return NextResponse.json({
    ok: true,
    audioUrl: publicUrl,
    sizeBytes: buffer.byteLength,
    attachedExamSlug: attachExamSlug || null,
  });
}

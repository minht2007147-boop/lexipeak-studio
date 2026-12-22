import { NextResponse } from 'next/server';
import { adminDb, verifyBearerToken } from '@/lib/firebase-admin';
import { VocabCard } from '@/types/exam';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const caller = await verifyBearerToken(req);
  if (!caller) {
    return NextResponse.json({ cards: [] }, { status: 200 });
  }

  try {
    const snap = await adminDb
      .collection('users')
      .doc(caller.uid)
      .collection('custom_vocab')
      .orderBy('createdAt', 'desc')
      .limit(200)
      .get();

    const cards = snap.docs.map((d) => d.data() as VocabCard);
    return NextResponse.json({ cards });
  } catch (err) {
    console.error('GET /api/vocab/custom error:', err);
    return NextResponse.json({ cards: [] }, { status: 200 });
  }
}

export async function POST(req: Request) {
  const caller = await verifyBearerToken(req);
  if (!caller) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const word = String(body.word || '').trim().slice(0, 120);
    const meaningVi = String(body.meaningVi || '').trim().slice(0, 300);
    const exampleEn = String(body.exampleEn || '').trim().slice(0, 400);
    const examTitle = String(body.examTitle || 'Từ lưu từ đề thi').trim().slice(0, 120);

    if (!word) {
      return NextResponse.json({ error: 'Thiếu từ/cụm từ cần lưu.' }, { status: 400 });
    }

    const slugId = `custom-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const card: VocabCard & { createdAt: string } = {
      cardId: slugId,
      word,
      phonetic: '',
      partOfSpeech: word.includes(' ') ? 'phrase' : 'vocab',
      level: 'C2',
      access: 'free',
      isPublic: false,
      meaningVi: meaningVi || 'Từ vựng lưu từ bài làm',
      definitionEn: `Saved from ${examTitle}`,
      exampleEn: exampleEn || word,
      exampleVi: meaningVi || '',
      collocations: [],
      synonyms: [],
      topic: examTitle,
      createdAt: new Date().toISOString(),
    };

    await adminDb
      .collection('users')
      .doc(caller.uid)
      .collection('custom_vocab')
      .doc(slugId)
      .set(card);

    return NextResponse.json({ ok: true, card });
  } catch (err) {
    console.error('POST /api/vocab/custom error:', err);
    return NextResponse.json({ error: 'Không thể lưu từ vựng.' }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  const caller = await verifyBearerToken(req);
  if (!caller) {
    return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
  }
  const { searchParams } = new URL(req.url);
  const cardId = (searchParams.get('cardId') || '').trim();
  if (!cardId) {
    return NextResponse.json({ error: 'Missing cardId' }, { status: 400 });
  }

  try {
    await adminDb
      .collection('users')
      .doc(caller.uid)
      .collection('custom_vocab')
      .doc(cardId)
      .delete();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
  }
}

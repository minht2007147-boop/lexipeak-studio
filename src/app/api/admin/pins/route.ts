import { NextResponse } from 'next/server';
import crypto from 'node:crypto';
import { adminDb, verifyBearerToken } from '@/lib/firebase-admin';
import { VipPin, VipPlanId } from '@/types/exam';

const PLAN_CONFIG: Record<Exclude<VipPlanId, 'free'>, { prefix: string; days: number }> = {
  sprint: { prefix: 'LP-SPRINT', days: 30 },
  pro: { prefix: 'LP-PRO', days: 90 },
  elite: { prefix: 'LP-ELITE', days: 365 },
};

function generatePinSuffix(): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const bytes = crypto.randomBytes(6);
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += alphabet[bytes[i] % alphabet.length];
  }
  return out;
}

export async function GET(req: Request) {
  const caller = await verifyBearerToken(req);
  if (!caller || !caller.isAdmin) {
    return NextResponse.json({ error: 'Forbidden — Admin only.' }, { status: 403 });
  }

  const snap = await adminDb.collection('vip_pins').limit(150).get();
  const pins = snap.docs.map((d) => d.data() as VipPin);
  pins.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json({ pins });
}

export async function POST(req: Request) {
  const caller = await verifyBearerToken(req);
  if (!caller || !caller.isAdmin) {
    return NextResponse.json({ error: 'Forbidden — Admin only.' }, { status: 403 });
  }

  const body = await req.json();
  const plan = body.plan as Exclude<VipPlanId, 'free'>;
  const count = Math.min(20, Math.max(1, Number(body.count || 1)));

  if (!PLAN_CONFIG[plan]) {
    return NextResponse.json({ error: 'Invalid VIP plan.' }, { status: 400 });
  }

  const { prefix, days } = PLAN_CONFIG[plan];
  const nowIso = new Date().toISOString();
  const batch = adminDb.batch();
  const created: VipPin[] = [];

  for (let i = 0; i < count; i++) {
    const code = `${prefix}-${generatePinSuffix()}`;
    const pin: VipPin = {
      code,
      plan,
      durationDays: days,
      status: 'active',
      createdBy: caller.email,
      redeemedBy: null,
      redeemedEmail: null,
      createdAt: nowIso,
      redeemedAt: null,
    };
    batch.set(adminDb.collection('vip_pins').doc(code), pin);
    created.push(pin);
  }

  await batch.commit();
  return NextResponse.json({ ok: true, created });
}

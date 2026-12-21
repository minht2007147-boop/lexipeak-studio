import { NextResponse } from 'next/server';
import { adminDb, verifyBearerToken } from '@/lib/firebase-admin';
import { UserProfile, VipPlanId } from '@/types/exam';

const PLAN_DAYS: Record<VipPlanId, number> = {
  free: 0,
  sprint: 30,
  pro: 90,
  elite: 365,
};

export async function GET(req: Request) {
  const caller = await verifyBearerToken(req);
  if (!caller || !caller.isAdmin) {
    return NextResponse.json({ error: 'Forbidden — Admin only.' }, { status: 403 });
  }

  const snap = await adminDb.collection('users').limit(200).get();
  const users = snap.docs.map((d) => d.data() as UserProfile);
  users.sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || ''));
  return NextResponse.json({ users });
}

export async function PATCH(req: Request) {
  const caller = await verifyBearerToken(req);
  if (!caller || !caller.isAdmin) {
    return NextResponse.json({ error: 'Forbidden — Admin only.' }, { status: 403 });
  }

  const body = await req.json();
  const uid = String(body.uid || '').trim();
  const plan = body.plan as VipPlanId;

  if (!uid || !['free', 'sprint', 'pro', 'elite'].includes(plan)) {
    return NextResponse.json({ error: 'Invalid uid or plan.' }, { status: 400 });
  }

  const nowIso = new Date().toISOString();
  const planExpiresAt =
    plan === 'free'
      ? null
      : new Date(Date.now() + PLAN_DAYS[plan] * 86400000).toISOString();

  await adminDb.collection('users').doc(uid).update({
    plan,
    planExpiresAt,
    updatedAt: nowIso,
  });

  return NextResponse.json({ ok: true, uid, plan, planExpiresAt });
}

import { NextResponse } from 'next/server';
import {
  adminDb,
  getOrCreateServerUserProfile,
  verifyBearerToken,
} from '@/lib/firebase-admin';
import { VIP_PLANS } from '@/lib/vip-plans';
import { VipPin } from '@/types/exam';

export async function POST(req: Request) {
  const caller = await verifyBearerToken(req);
  if (!caller) {
    return NextResponse.json(
      { error: 'Vui lòng đăng nhập tài khoản trước khi kích hoạt mã PIN VIP.' },
      { status: 401 }
    );
  }

  const body = await req.json();
  const code = String(body.code || '')
    .trim()
    .toUpperCase();

  if (!code || code.length < 5) {
    return NextResponse.json({ error: 'Định dạng mã PIN không hợp lệ.' }, { status: 400 });
  }

  await getOrCreateServerUserProfile(caller);

  try {
    const result = await adminDb.runTransaction(async (tx) => {
      const pinRef = adminDb.collection('vip_pins').doc(code);
      const userRef = adminDb.collection('users').doc(caller.uid);

      const [pinSnap, userSnap] = await Promise.all([tx.get(pinRef), tx.get(userRef)]);
      if (!pinSnap.exists) {
        throw new Error('Mã PIN không tồn tại trên hệ thống.');
      }

      const pin = pinSnap.data() as VipPin;
      if (pin.status !== 'active') {
        throw new Error('Mã PIN này đã được sử dụng trước đó.');
      }

      const now = Date.now();
      const nowIso = new Date(now).toISOString();
      const userData = userSnap.data() || {};
      const currentExpiry =
        userData.planExpiresAt && new Date(userData.planExpiresAt).getTime() > now
          ? new Date(userData.planExpiresAt).getTime()
          : now;

      const nextExpiresAt = new Date(
        currentExpiry + pin.durationDays * 86400000
      ).toISOString();

      tx.update(pinRef, {
        status: 'redeemed',
        redeemedBy: caller.uid,
        redeemedEmail: caller.email,
        redeemedAt: nowIso,
      });

      tx.update(userRef, {
        plan: pin.plan,
        planExpiresAt: nextExpiresAt,
        updatedAt: nowIso,
      });

      const planMeta = VIP_PLANS.find((p) => p.id === pin.plan);
      return {
        plan: pin.plan,
        planLabel: planMeta?.name || `VIP ${pin.plan.toUpperCase()}`,
        planExpiresAt: nextExpiresAt,
      };
    });

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: (err as Error)?.message || 'Không thể kích hoạt mã PIN.' },
      { status: 400 }
    );
  }
}

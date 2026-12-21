import { NextResponse } from 'next/server';
import {
  ensureCatalogSeeded,
  getOrCreateServerUserProfile,
  verifyBearerToken,
} from '@/lib/firebase-admin';

export async function POST(req: Request) {
  await ensureCatalogSeeded();
  const caller = await verifyBearerToken(req);
  if (!caller) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }
  const profile = await getOrCreateServerUserProfile(caller);
  return NextResponse.json({ profile, isAdmin: caller.isAdmin });
}

import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth, DecodedIdToken } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { ALL_SEED_EXAMS, STARTER_VOCAB_CARDS } from './seed';
import { UserProfile, VipPlanId } from '@/types/exam';

export const ADMIN_EMAILS = ['minhmuop2007@gmail.com', 'minht2007147@gmail.com'];

const adminApp =
  getApps().length > 0
    ? getApp()
    : initializeApp({
        projectId: firebaseConfig.projectId,
      });

export const adminDb = getFirestore(adminApp, firebaseConfig.firestoreDatabaseId);
try {
  adminDb.settings({ ignoreUndefinedProperties: true });
} catch {
  // Already configured in this process
}
export const adminAuth = getAuth(adminApp);

export function isVerifiedAdminEmail(email?: string | null, emailVerified?: boolean): boolean {
  if (!email || !emailVerified) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
}

export interface VerifiedCaller {
  uid: string;
  email: string;
  emailVerified: boolean;
  displayName: string;
  photoURL: string;
  isAdmin: boolean;
  token: DecodedIdToken;
}

export async function verifyBearerToken(req: Request): Promise<VerifiedCaller | null> {
  const authHeader = req.headers.get('authorization') || req.headers.get('Authorization');
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  try {
    const decoded = await adminAuth.verifyIdToken(idToken);
    const email = (decoded.email || '').toLowerCase();
    const emailVerified = Boolean(decoded.email_verified);
    return {
      uid: decoded.uid,
      email,
      emailVerified,
      displayName: decoded.name || (email ? email.split('@')[0] : 'Học viên LexiPeak'),
      photoURL: decoded.picture || '',
      isAdmin: isVerifiedAdminEmail(email, emailVerified),
      token: decoded,
    };
  } catch (err) {
    console.error('verifyIdToken failed:', err);
    return null;
  }
}

export function isPlanActiveVip(plan: VipPlanId, planExpiresAt: string | null): boolean {
  if (plan === 'free') return false;
  if (!planExpiresAt) return true;
  return new Date(planExpiresAt).getTime() > Date.now();
}

export async function getOrCreateServerUserProfile(caller: VerifiedCaller): Promise<UserProfile> {
  const userRef = adminDb.collection('users').doc(caller.uid);
  const snap = await userRef.get();
  const nowIso = new Date().toISOString();
  const todayKey = nowIso.slice(0, 10);

  if (!snap.exists) {
    const freshProfile: UserProfile = {
      uid: caller.uid,
      email: caller.email,
      displayName: caller.displayName,
      photoURL: caller.photoURL,
      plan: 'free',
      planExpiresAt: null,
      role: caller.isAdmin ? 'admin' : 'student',
      aiWritingUsedToday: 0,
      aiWritingDate: todayKey,
      studyDates: [todayKey],
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await userRef.set(freshProfile);
    return freshProfile;
  }

  const data = snap.data() as UserProfile;
  const updates: Partial<UserProfile> = {};

  if (caller.isAdmin && data.role !== 'admin') {
    updates.role = 'admin';
  }
  if (data.plan !== 'free' && data.planExpiresAt && new Date(data.planExpiresAt).getTime() <= Date.now()) {
    updates.plan = 'free';
    updates.planExpiresAt = null;
  }
  if (Object.keys(updates).length > 0) {
    updates.updatedAt = nowIso;
    await userRef.update(updates);
    return { ...data, ...updates };
  }
  return data;
}

let seedPromise: Promise<void> | null = null;

export async function ensureCatalogSeeded(): Promise<void> {
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const featuredRef = adminDb.collection('exams').doc('de-chon-dtqg-an-giang-2026-2027-vong-2');
      const featuredContentRef = adminDb
        .collection('exam_contents')
        .doc('de-chon-dtqg-an-giang-2026-2027-vong-2');
      const ieltsR02Ref = adminDb.collection('exams').doc('ielts-reading-texting-the-television');
      const vocabCheck = await adminDb.collection('vocab_cards').limit(1).get();
      const [featuredSnap, contentSnap, ieltsR02Snap] = await Promise.all([
        featuredRef.get(),
        featuredContentRef.get(),
        ieltsR02Ref.get(),
      ]);

      if (featuredSnap.exists && contentSnap.exists && ieltsR02Snap.exists && !vocabCheck.empty) {
        return;
      }

      const batch = adminDb.batch();
      for (const exam of ALL_SEED_EXAMS) {
        batch.set(adminDb.collection('exams').doc(exam.slug), exam.summary, { merge: true });
        batch.set(adminDb.collection('exam_contents').doc(exam.slug), exam, { merge: true });
      }
      for (const card of STARTER_VOCAB_CARDS) {
        batch.set(adminDb.collection('vocab_cards').doc(card.cardId), card, { merge: true });
      }
      await batch.commit();
      console.log('Seeded LexiPeak catalog (8 exams + 12 C1/C2 flashcards) into Firestore.');
    } catch (err) {
      seedPromise = null;
      console.error('Failed to auto-seed catalog:', err);
    }
  })();

  return seedPromise;
}

import { NextRequest, NextResponse } from 'next/server';

const MALICIOUS_UA_REGEX =
  /\b(sqlmap|nikto|acunetix|wpscan|masscan|zgrab|nmap)\b/i;

const EXPLOIT_PATH_PATTERNS = [
  /^\/\.env(\b|\/|\.)/i,
  /^\/\.git(\b|\/)/i,
  /^\/wp-login\.php/i,
  /^\/wp-admin(\b|\/)/i,
  /^\/xmlrpc\.php/i,
  /^\/phpinfo(\.php)?/i,
];

const RATE_LIMIT_RULES: { prefix: string; maxPerMin: number }[] = [
  { prefix: '/api/redeem-pin', maxPerMin: 10 },
  { prefix: '/api/vip/redeem', maxPerMin: 10 },
  { prefix: '/api/grade-writing', maxPerMin: 15 },
  { prefix: '/api/submissions', maxPerMin: 30 },
];

// Sliding-window in-memory rate-limit store (per Edge/Node instance)
const rateBuckets = new Map<string, number[]>();
const WINDOW_MS = 60_000;

function applySecurityHeaders(res: NextResponse): NextResponse {
  res.headers.set('X-Content-Type-Options', 'nosniff');
  res.headers.set('X-Frame-Options', 'DENY');
  res.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.headers.set(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=()'
  );
  res.headers.set(
    'Strict-Transport-Security',
    'max-age=31536000; includeSubDomains'
  );
  return res;
}

function getClientIp(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for');
  if (fwd) return fwd.split(',')[0].trim();
  const realIp = req.headers.get('x-real-ip');
  if (realIp) return realIp.trim();
  return 'unknown';
}

function checkRateLimit(key: string, maxPerMin: number): { allowed: boolean; retryAfterSec: number } {
  const now = Date.now();
  const cutoff = now - WINDOW_MS;
  const timestamps = (rateBuckets.get(key) || []).filter((t) => t > cutoff);

  if (timestamps.length >= maxPerMin) {
    const oldest = timestamps[0] || now;
    const retryAfterSec = Math.max(1, Math.ceil((oldest + WINDOW_MS - now) / 1000));
    rateBuckets.set(key, timestamps);
    return { allowed: false, retryAfterSec };
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);

  // Periodic lightweight cleanup to keep memory bounded
  if (rateBuckets.size > 2000) {
    for (const [k, list] of rateBuckets.entries()) {
      const fresh = list.filter((t) => t > cutoff);
      if (fresh.length === 0) rateBuckets.delete(k);
      else rateBuckets.set(k, fresh);
    }
  }

  return { allowed: true, retryAfterSec: 0 };
}

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;
  const ua = req.headers.get('user-agent') || '';

  // 1. Block known malicious vulnerability scanners & exploit path probes
  const isExploitPath = EXPLOIT_PATH_PATTERNS.some((rx) => rx.test(pathname));
  const isMaliciousScanner = MALICIOUS_UA_REGEX.test(ua);

  if (isExploitPath || isMaliciousScanner) {
    const blocked = NextResponse.json(
      {
        error: 'Forbidden by LexiPeak Edge Shield',
        code: isExploitPath ? 'EXPLOIT_PROBE_BLOCKED' : 'SCANNER_UA_BLOCKED',
      },
      { status: 403 }
    );
    return applySecurityHeaders(blocked);
  }

  // 2. Sliding-window rate limiter on sensitive mutation/AI routes
  const matchedRule = RATE_LIMIT_RULES.find((r) => pathname.startsWith(r.prefix));
  if (matchedRule && req.method === 'POST') {
    const ip = getClientIp(req);
    const bucketKey = `${matchedRule.prefix}:${ip}`;
    const { allowed, retryAfterSec } = checkRateLimit(bucketKey, matchedRule.maxPerMin);
    if (!allowed) {
      const limited = NextResponse.json(
        {
          error: 'Quá nhiều yêu cầu trong 1 phút. Vui lòng thử lại sau giây lát.',
          code: 'RATE_LIMIT_EXCEEDED',
          retryAfterSec,
        },
        {
          status: 429,
          headers: { 'Retry-After': String(retryAfterSec) },
        }
      );
      return applySecurityHeaders(limited);
    }
  }

  // 3. Normal request — attach hardened security headers
  return applySecurityHeaders(NextResponse.next());
}

export const config = {
  matcher: [
    /*
     * Run on all routes except Next.js internal static/image chunks
     * (still runs on /.env, /.git, /wp-login.php, /api/*, and all pages)
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};

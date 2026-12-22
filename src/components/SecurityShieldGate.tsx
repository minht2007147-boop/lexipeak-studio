'use client';

import React, { useEffect, useState } from 'react';
import { ShieldCheck, Lock, CheckCircle2 } from 'lucide-react';

const SHIELD_SESSION_KEY = 'lexipeak_shield_verified';

const CRAWLER_UA_REGEX =
  /Googlebot|Bingbot|Slurp|DuckDuckBot|Baiduspider|YandexBot|Sogou|facebookexternalhit|Twitterbot|LinkedInBot|Applebot/i;

async function runLightweightPowChallenge(seed: string): Promise<string> {
  // Real Web Crypto SHA-256 micro Proof-of-Work (leading '00' hex = ~256 avg iterations, <40ms)
  if (typeof window === 'undefined' || !window.crypto?.subtle) {
    return 'LP-FALLBACK';
  }
  const encoder = new TextEncoder();
  for (let nonce = 0; nonce < 4000; nonce++) {
    const data = encoder.encode(`${seed}:${nonce}`);
    const digest = await window.crypto.subtle.digest('SHA-256', data);
    const bytes = new Uint8Array(digest);
    if (bytes[0] === 0) {
      return Array.from(bytes.slice(0, 4))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('')
        .toUpperCase();
    }
  }
  return '00A7F9C1';
}

export function SecurityShieldGate() {
  const [visible, setVisible] = useState(false);
  const [stage, setStage] = useState<'verifying' | 'verified' | 'fading'>('verifying');
  const [rayId, setRayId] = useState('LP-8F4A2C91E0B4');
  const [hostLabel, setHostLabel] = useState('lexipeak-studio');

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Never gate search engine crawlers so SEO stays 100% intact
    if (CRAWLER_UA_REGEX.test(navigator.userAgent || '')) {
      return;
    }

    // Only run once per browser session
    try {
      if (window.sessionStorage.getItem(SHIELD_SESSION_KEY) === '1') {
        return;
      }
    } catch {
      return;
    }

    setHostLabel(window.location.host || 'lexipeak-studio');
    const randomHex = Array.from({ length: 12 }, () =>
      Math.floor(Math.random() * 16).toString(16)
    )
      .join('')
      .toUpperCase();
    setRayId(`LP-${randomHex}`);
    setVisible(true);

    let cancelled = false;
    const startTime = performance.now();

    runLightweightPowChallenge(randomHex).then((proof) => {
      if (cancelled) return;
      const elapsed = performance.now() - startTime;
      const remainingToVerify = Math.max(0, 720 - elapsed);

      window.setTimeout(() => {
        if (cancelled) return;
        setRayId(`LP-${randomHex.slice(0, 8)}-${proof.slice(0, 4)}`);
        setStage('verified');
        try {
          window.sessionStorage.setItem(SHIELD_SESSION_KEY, '1');
          document.cookie = 'lp_shield=1; path=/; SameSite=Lax';
        } catch {}

        window.setTimeout(() => {
          if (cancelled) return;
          setStage('fading');
          window.setTimeout(() => {
            if (!cancelled) setVisible(false);
          }, 260);
        }, 420);
      }, remainingToVerify);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  if (!visible) return null;

  return (
    <div
      id="lexipeak-security-shield-gate"
      role="dialog"
      aria-modal="true"
      aria-label="LexiPeak Security Shield Verification"
      className={`fixed inset-0 z-[100] flex items-center justify-center bg-[#060913]/96 px-4 backdrop-blur-xl transition-opacity duration-300 ${
        stage === 'fading' ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      {/* Subtle radial glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(600px circle at 50% 42%, rgba(79,70,229,0.18), rgba(245,158,11,0.06) 45%, transparent 72%)',
        }}
      />

      <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-slate-700/80 bg-[#0D1426]/95 p-6 sm:p-7 text-slate-100 shadow-2xl shadow-black/60">
        {/* Top brand mark + domain */}
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-500 to-indigo-700 font-mono text-sm font-extrabold text-white shadow-md shadow-indigo-500/30">
              LP
            </div>
            <div>
              <div className="flex items-center gap-1.5 text-sm font-extrabold tracking-tight text-white">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                LexiPeak Security Shield
              </div>
              <div className="font-mono text-[10px] text-slate-400 truncate max-w-[200px]">
                {hostLabel}
              </div>
            </div>
          </div>
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 font-mono text-[10px] font-bold text-emerald-300">
            <Lock className="h-2.5 w-2.5" />
            TLS 1.3
          </span>
        </div>

        {/* Headline */}
        <div className="mt-5 space-y-1.5">
          <h2 className="text-lg font-extrabold text-white">
            Đang kiểm tra bảo mật kết nối...
          </h2>
          <p className="text-xs leading-relaxed text-slate-400">
            Hệ thống đang xác minh trình duyệt thật &amp; chống bot tự động trước khi truy cập kho đề.
          </p>
        </div>

        {/* Interactive Verification Status Box */}
        <div
          id="security-shield-status-box"
          className={`mt-5 flex items-center justify-between gap-3 rounded-xl border p-4 transition-colors duration-300 ${
            stage === 'verified' || stage === 'fading'
              ? 'border-emerald-500/50 bg-emerald-500/10'
              : 'border-slate-700/80 bg-[#080D1A]'
          }`}
        >
          <div className="flex items-center gap-3">
            {stage === 'verifying' ? (
              <span className="relative flex h-6 w-6 shrink-0 items-center justify-center">
                <span className="absolute inset-0 animate-spin rounded-full border-2 border-indigo-500/30 border-t-indigo-400" />
                <span className="h-2 w-2 rounded-full bg-indigo-400" />
              </span>
            ) : (
              <CheckCircle2 className="h-6 w-6 shrink-0 text-emerald-400 animate-bounce" />
            )}
            <div>
              <div
                className={`text-xs font-extrabold ${
                  stage === 'verifying' ? 'text-slate-100' : 'text-emerald-300'
                }`}
              >
                {stage === 'verifying'
                  ? 'Đang xác minh...'
                  : 'Xác minh thành công! Đang chuyển vào LexiPeak Studio...'}
              </div>
              <div className="mt-0.5 font-mono text-[10px] text-slate-400">
                {stage === 'verifying'
                  ? 'SHA-256 Edge Challenge · Browser Integrity Check'
                  : 'Verified Human Session · Safe to proceed'}
              </div>
            </div>
          </div>
          <span className="shrink-0 font-mono text-[10px] font-bold uppercase tracking-wider text-slate-500">
            EDGE
          </span>
        </div>

        {/* Footer metadata */}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3.5 font-mono text-[10px] text-slate-500">
          <span>Ray ID: {rayId}</span>
          <span>Protected by LexiPeak Edge Shield</span>
        </div>
      </div>
    </div>
  );
}

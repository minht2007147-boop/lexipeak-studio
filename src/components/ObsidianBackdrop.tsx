'use client';

import React, { useEffect, useRef } from 'react';
import { useSiteTheme } from '@/context/ThemeContext';

export function ObsidianBackdrop() {
  const { isObsidian } = useSiteTheme();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    if (!isObsidian) return;
    if (typeof window === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = window.innerWidth;
    let height = window.innerHeight;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);

    const resize = () => {
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();

    const palette = [
      'rgba(251, 191, 36, 0.55)', // warm gold dust
      'rgba(129, 140, 248, 0.52)', // indigo starlight
      'rgba(52, 211, 153, 0.40)', // emerald spark
      'rgba(226, 232, 240, 0.42)', // soft starlight white
    ];

    const particles = Array.from({ length: 45 }, () => ({
      x: Math.random() * width,
      y: Math.random() * height,
      r: 0.7 + Math.random() * 1.6,
      vx: (Math.random() - 0.5) * 0.22,
      vy: -0.08 - Math.random() * 0.22,
      color: palette[Math.floor(Math.random() * palette.length)],
      phase: Math.random() * Math.PI * 2,
    }));

    let rafId = 0;
    let paused = document.hidden;

    const onVisibility = () => {
      paused = document.hidden;
      if (!paused) {
        rafId = requestAnimationFrame(render);
      }
    };

    const render = (now: number) => {
      if (paused) return;
      ctx.clearRect(0, 0, width, height);

      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.y < -10) {
          p.y = height + 10;
          p.x = Math.random() * width;
        }
        if (p.x < -10) p.x = width + 10;
        if (p.x > width + 10) p.x = -10;

        const twinkle = 0.55 + 0.45 * Math.sin(now * 0.0016 + p.phase);
        ctx.save();
        ctx.globalAlpha = twinkle;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      rafId = requestAnimationFrame(render);
    };

    window.addEventListener('resize', resize);
    document.addEventListener('visibilitychange', onVisibility);
    rafId = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [isObsidian]);

  if (!isObsidian) return null;

  return (
    <div
      id="obsidian-ambient-backdrop"
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden no-print"
      style={{
        background:
          'radial-gradient(1200px 680px at 50% -10%, rgba(79,70,229,0.22), transparent 62%), radial-gradient(700px 500px at 14% 26%, rgba(245,158,11,0.10), transparent 60%), radial-gradient(720px 520px at 88% 32%, rgba(16,185,129,0.09), transparent 62%), linear-gradient(180deg, #060913 0%, #090E1D 52%, #0B1122 100%)',
      }}
    >
      {/* Left subtle geometric constellation/circuit lines */}
      <svg
        className="absolute left-0 top-16 h-[560px] w-[260px] opacity-[0.14]"
        viewBox="0 0 260 560"
        fill="none"
      >
        <path
          d="M0 70 H72 L116 114 V220 L84 252 H24 M0 340 H94 L148 394 V480"
          stroke="#818CF8"
          strokeWidth="1"
        />
        <circle cx="116" cy="114" r="3" fill="#FBBF24" />
        <circle cx="84" cy="252" r="2.5" fill="#818CF8" />
        <circle cx="148" cy="394" r="3" fill="#34D399" />
      </svg>

      {/* Right subtle geometric constellation/circuit lines */}
      <svg
        className="absolute right-0 top-24 h-[560px] w-[260px] opacity-[0.14]"
        viewBox="0 0 260 560"
        fill="none"
      >
        <path
          d="M260 90 H188 L142 136 V246 L178 282 H236 M260 370 H164 L118 416 V510"
          stroke="#FBBF24"
          strokeWidth="1"
        />
        <circle cx="142" cy="136" r="3" fill="#818CF8" />
        <circle cx="178" cy="282" r="2.5" fill="#FBBF24" />
        <circle cx="118" cy="416" r="3" fill="#34D399" />
      </svg>

      {/* Lightweight Canvas2D drifting starlight & gold dust (~45 particles) */}
      <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
    </div>
  );
}

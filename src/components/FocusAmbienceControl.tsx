'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Headphones, Volume2, VolumeX, CloudRain, Library } from 'lucide-react';

type AmbienceMode = 'off' | 'library' | 'rain';

/**
 * Zero-asset procedural WebAudio Focus Ambience:
 * - "library": warm low-pass filtered Brownian noise (cozy library hum)
 * - "rain": soft band-pass filtered pink noise with gentle raindrop modulation
 * Strictly used in Practice Mode & /vocab (NEVER in Real Exam Mode).
 */
export function FocusAmbienceControl({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<AmbienceMode>('off');
  const [volume, setVolume] = useState(0.28);

  const ctxRef = useRef<AudioContext | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const wrapRef = useRef<HTMLDivElement | null>(null);

  const stopAudio = () => {
    try {
      sourceRef.current?.stop();
    } catch {}
    sourceRef.current = null;
    if (ctxRef.current) {
      ctxRef.current.close().catch(() => {});
      ctxRef.current = null;
    }
    gainRef.current = null;
  };

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    window.addEventListener('mousedown', onOutside);
    return () => {
      window.removeEventListener('mousedown', onOutside);
      stopAudio();
    };
  }, []);

  useEffect(() => {
    if (gainRef.current && ctxRef.current) {
      gainRef.current.gain.setTargetAtTime(volume * 0.25, ctxRef.current.currentTime, 0.08);
    }
  }, [volume]);

  const selectMode = (next: AmbienceMode) => {
    stopAudio();
    setMode(next);
    if (next === 'off' || typeof window === 'undefined') return;

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new AudioCtx();
      const sampleRate = ctx.sampleRate;
      const length = sampleRate * 4; // 4-second seamless buffer
      const buffer = ctx.createBuffer(1, length, sampleRate);
      const data = buffer.getChannelData(0);

      if (next === 'library') {
        // Warm Brownian noise
        let lastOut = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          data[i] = (lastOut + 0.02 * white) / 1.02;
          lastOut = data[i];
          data[i] *= 2.6;
        }
      } else {
        // Soft Pink noise (gentle rain texture)
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < length; i++) {
          const white = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + white * 0.0555179;
          b1 = 0.99332 * b1 + white * 0.0750759;
          b2 = 0.969 * b2 + white * 0.153852;
          b3 = 0.8665 * b3 + white * 0.3104856;
          b4 = 0.55 * b4 + white * 0.5329522;
          b5 = -0.7616 * b5 - white * 0.016898;
          data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362) * 0.06;
          b6 = white * 0.115926;
        }
      }

      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const filter = ctx.createBiquadFilter();
      if (next === 'library') {
        filter.type = 'lowpass';
        filter.frequency.value = 380;
      } else {
        filter.type = 'bandpass';
        filter.frequency.value = 950;
        filter.Q.value = 0.65;
      }

      const gain = ctx.createGain();
      gain.gain.value = volume * 0.25;

      source.connect(filter);
      filter.connect(gain);
      gain.connect(ctx.destination);
      source.start();

      ctxRef.current = ctx;
      gainRef.current = gain;
      sourceRef.current = source;
    } catch {
      setMode('off');
    }
  };

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        id="focus-ambience-btn"
        onClick={() => setOpen((v) => !v)}
        title="Không gian học tập (Âm thanh tập trung WebAudio)"
        className={`inline-flex items-center gap-1.5 rounded-lg border font-bold transition ${
          compact ? 'h-8 px-2 text-[11px]' : 'px-3 py-2 text-xs'
        } ${
          mode !== 'off'
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 ring-1 ring-emerald-200'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
        }`}
      >
        <Headphones className={`h-3.5 w-3.5 ${mode !== 'off' ? 'text-emerald-600 animate-pulse' : 'text-indigo-600'}`} />
        <span className={compact ? 'hidden xl:inline' : ''}>
          {mode === 'library'
            ? 'Thư viện'
            : mode === 'rain'
            ? 'Mưa nhẹ'
            : 'Không gian học'}
        </span>
      </button>

      {open && (
        <div
          id="focus-ambience-popover"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-3.5 shadow-xl ring-1 ring-black/5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-900">
              🎧 Không gian học tập
            </span>
            <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-bold text-indigo-700">
              WebAudio
            </span>
          </div>

          <div className="space-y-1.5">
            {(
              [
                { id: 'off', label: 'Tắt âm nền', desc: 'Im lặng hoàn toàn', icon: VolumeX },
                { id: 'library', label: 'Thư viện yên tĩnh', desc: 'Brown noise ấm áp', icon: Library },
                { id: 'rain', label: 'Mưa nhẹ tập trung', desc: 'Pink noise dịu mắt', icon: CloudRain },
              ] as const
            ).map((opt) => {
              const Icon = opt.icon;
              const active = mode === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  id={`ambience-opt-${opt.id}`}
                  onClick={() => selectMode(opt.id)}
                  className={`flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-50/70 text-indigo-950'
                      : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                  <div className="min-w-0">
                    <div className="text-xs font-bold leading-tight">{opt.label}</div>
                    <div className="text-[10px] text-slate-500">{opt.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          {mode !== 'off' && (
            <div className="flex items-center gap-2 border-t border-slate-100 pt-2.5">
              <Volume2 className="h-3.5 w-3.5 shrink-0 text-indigo-600" />
              <input
                type="range"
                min={0.05}
                max={1}
                step={0.05}
                value={volume}
                onChange={(e) => setVolume(Number(e.target.value))}
                aria-label="Âm lượng không gian học"
                className="h-1.5 flex-1 cursor-pointer accent-indigo-600"
              />
              <span className="w-8 text-right font-mono text-[10px] font-bold text-slate-600">
                {Math.round(volume * 100)}%
              </span>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

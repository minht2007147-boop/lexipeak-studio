'use client';

import React, { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  RotateCw,
  Volume2,
  VolumeX,
  ExternalLink,
  HardDrive,
  X,
} from 'lucide-react';
import { ExamSessionMode } from '@/types/exam';

export function toStreamAudioUrl(rawUrl?: string): string {
  if (!rawUrl) return '';
  if (rawUrl.startsWith('/api/audio/')) return rawUrl;
  if (rawUrl.startsWith('/audio/')) {
    return `/api/audio/${rawUrl.slice('/audio/'.length)}`;
  }
  return rawUrl;
}

function formatAudioTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function ListeningAudioBar({
  audioUrl,
  fallbackDriveUrl,
  audioDurationLabel,
  examMode,
  submitted,
  listenRule,
  audioStartHint,
}: {
  audioUrl?: string;
  fallbackDriveUrl?: string;
  audioDurationLabel?: string;
  examMode: ExamSessionMode;
  submitted: boolean;
  listenRule?: 'once' | 'twice';
  audioStartHint?: string;
}) {
  const streamUrl = toStreamAudioUrl(audioUrl);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [rate, setRate] = useState(1.0);
  const [volume, setVolume] = useState(1.0);
  const [muted, setMuted] = useState(false);
  const [endedCount, setEndedCount] = useState(0);
  const [showDriveBackup, setShowDriveBackup] = useState(false);
  const [playError, setPlayError] = useState(false);

  useEffect(() => {
    setPlayError(false);
    setPlaying(false);
  }, [streamUrl]);

  const isRealLocked = examMode === 'real' && !submitted;
  const maxPlays = isRealLocked ? (listenRule === 'once' ? 1 : 2) : 999;
  const playsExhausted = isRealLocked && endedCount >= maxPlays;

  const togglePlay = () => {
    const el = audioRef.current;
    if (!el) return;
    if (el.paused) {
      if (playsExhausted) return;
      setPlayError(false);
      el.play()
        .then(() => setPlaying(true))
        .catch(() => {
          setPlaying(false);
          setPlayError(true);
        });
    } else {
      el.pause();
      setPlaying(false);
    }
  };

  const seekBy = (delta: number) => {
    const el = audioRef.current;
    if (!el || isRealLocked) return;
    const next = Math.max(0, Math.min(el.duration || duration || 1773, el.currentTime + delta));
    el.currentTime = next;
    setCurrentTime(next);
  };

  const cycleRate = () => {
    if (isRealLocked) return;
    const next = rate === 1.0 ? 1.15 : rate === 1.15 ? 0.85 : 1.0;
    setRate(next);
    if (audioRef.current) {
      audioRef.current.playbackRate = next;
    }
  };

  const toggleMute = () => {
    const next = !muted;
    setMuted(next);
    if (audioRef.current) audioRef.current.muted = next;
  };

  const handleVolumeChange = (nextVol: number) => {
    setVolume(nextVol);
    setMuted(nextVol === 0);
    if (audioRef.current) {
      audioRef.current.volume = nextVol;
      audioRef.current.muted = nextVol === 0;
    }
  };

  if (!streamUrl) return null;

  return (
    <div className="relative flex h-full items-center gap-1.5 sm:gap-2">
      <audio
        ref={audioRef}
        id="exam-listening-audio-el"
        src={streamUrl}
        preload="metadata"
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
          setPlayError(false);
        }}
        onCanPlay={() => setPlayError(false)}
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => {
          setPlaying(false);
          setEndedCount((c) => c + 1);
        }}
        onError={() => {
          setPlaying(false);
          setPlayError(true);
        }}
      />

      {isRealLocked && listenRule && (
        <span
          title={audioStartHint || ''}
          className="hidden md:inline-flex items-center rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-900 whitespace-nowrap"
        >
          {listenRule === 'once' ? 'Nghe 1 lần' : 'Nghe 2 lần'}
        </span>
      )}

      <button
        type="button"
        id="audio-play-pause-btn"
        disabled={playsExhausted}
        onClick={togglePlay}
        title={playsExhausted ? 'Đã hết lượt nghe theo quy định Thi Thật' : playing ? 'Tạm dừng' : 'Phát Audio'}
        className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-2xs transition hover:bg-indigo-700 disabled:opacity-40"
      >
        {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5 translate-x-[0.5px]" />}
      </button>

      {!isRealLocked && (
        <>
          <button
            type="button"
            onClick={() => seekBy(-10)}
            title="Lùi 10 giây"
            className="hidden sm:inline-flex h-6 w-6 items-center justify-center rounded text-slate-600 hover:bg-slate-200/80"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={() => seekBy(10)}
            title="Tua tới 10 giây"
            className="hidden sm:inline-flex h-6 w-6 items-center justify-center rounded text-slate-600 hover:bg-slate-200/80"
          >
            <RotateCw className="h-3.5 w-3.5" />
          </button>
        </>
      )}

      <input
        type="range"
        min={0}
        max={duration || 1773}
        value={Math.min(currentTime, duration || 1773)}
        disabled={isRealLocked}
        onChange={(e) => {
          if (isRealLocked) return;
          const next = Number(e.target.value);
          setCurrentTime(next);
          if (audioRef.current) audioRef.current.currentTime = next;
        }}
        aria-label="Thanh tiến độ Audio"
        className="h-1.5 w-20 sm:w-32 xl:w-44 cursor-pointer accent-indigo-600 disabled:cursor-not-allowed"
      />

      <span className="shrink-0 font-mono text-[11px] font-bold tabular-nums text-slate-700">
        {formatAudioTime(currentTime)} / {duration > 0 ? formatAudioTime(duration) : audioDurationLabel || '29:33'}
      </span>

      {!isRealLocked && (
        <button
          type="button"
          onClick={cycleRate}
          title="Đổi tốc độ phát"
          className="hidden sm:inline-flex rounded border border-slate-300 bg-white px-1.5 py-0.5 font-mono text-[10px] font-bold text-slate-700 hover:bg-slate-100"
        >
          {rate.toFixed(rate === 1 ? 1 : 2)}x
        </button>
      )}

      <button
        type="button"
        onClick={toggleMute}
        title={muted ? 'Bật âm lượng' : 'Tắt tiếng'}
        className="hidden md:inline-flex h-6 w-6 items-center justify-center rounded text-slate-600 hover:bg-slate-200/80"
      >
        {muted || volume === 0 ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
      </button>

      <input
        type="range"
        min={0}
        max={1}
        step={0.05}
        value={muted ? 0 : volume}
        onChange={(e) => handleVolumeChange(Number(e.target.value))}
        aria-label="Âm lượng"
        className="hidden xl:block h-1 w-14 cursor-pointer accent-indigo-600"
      />

      {fallbackDriveUrl && (
        <button
          type="button"
          onClick={() => setShowDriveBackup((v) => !v)}
          title="Nguồn phát dự phòng Google Drive"
          className={`inline-flex h-6 items-center gap-1 rounded px-1.5 text-[10px] font-bold transition ${
            playError || showDriveBackup
              ? 'bg-amber-100 text-amber-900 ring-1 ring-amber-300'
              : 'text-slate-500 hover:bg-slate-200/80 hover:text-slate-700'
          }`}
        >
          <HardDrive className="h-3 w-3" />
          <span className="hidden lg:inline">Drive</span>
        </button>
      )}

      {/* Secondary Drive backup popover — NEVER shown as red banner on initial load */}
      {showDriveBackup && fallbackDriveUrl && (
        <div className="fixed right-4 top-24 z-50 w-80 sm:w-96 rounded-xl border border-slate-200 bg-white p-3 shadow-2xl ring-1 ring-black/5 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-slate-800">
            <span>Trình phát dự phòng (Google Drive)</span>
            <button
              type="button"
              onClick={() => setShowDriveBackup(false)}
              className="rounded p-0.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          {playError && (
            <p className="text-[11px] font-medium text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1.5">
              Không thể phát tự động luồng chính. Bạn có thể nghe trực tiếp bằng trình phát dự phòng bên dưới.
            </p>
          )}
          <iframe
            src="https://drive.google.com/file/d/1H9crY6kJ4sPbVpcKah6OM3kJvIky7-ZY/preview"
            className="h-16 w-full rounded-lg border border-slate-200 bg-slate-50"
            allow="autoplay"
            title="Google Drive Audio Backup"
          />
          <a
            href={fallbackDriveUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[11px] font-bold text-indigo-600 hover:underline"
          >
            Mở file Audio trên Google Drive
            <ExternalLink className="h-3 w-3" />
          </a>
        </div>
      )}
    </div>
  );
}

import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play, Volume2, AlertCircle, RotateCcw } from 'lucide-react';
import { AudioRecordingEntry, ExamMode } from '../types/aptis';

interface AudioPlayerProps {
  audioKey: string;
  recording: AudioRecordingEntry | null;
  label?: string;
  mode: ExamMode;
  maxReplays?: number;
  playCount?: number;
  onIncrementPlay?: (audioKey: string) => void;
  unlimited?: boolean;
}

function formatTime(sec: number): string {
  if (!Number.isFinite(sec) || sec < 0) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const AudioPlayer: React.FC<AudioPlayerProps> = ({
  audioKey,
  recording,
  label,
  mode,
  maxReplays = 2,
  playCount = 0,
  onIncrementPlay,
  unlimited = false,
}) => {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState<number>(recording?.duration ?? 0);
  const [hasActiveRun, setHasActiveRun] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [loadError, setLoadError] = useState(false);

  const isStrict = mode === 'strict' && !unlimited;
  const isLocked = isStrict && playCount >= maxReplays && !hasActiveRun;

  useEffect(() => {
    const el = audioRef.current;
    if (el) {
      el.pause();
      el.currentTime = 0;
    }
    setIsPlaying(false);
    setCurrentTime(0);
    setDuration(recording?.duration ?? 0);
    setHasActiveRun(false);
    setLoadError(false);
  }, [audioKey, recording?.url, recording?.duration]);

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = isStrict ? 1 : playbackRate;
    }
  }, [playbackRate, isStrict]);

  const handleTogglePlay = async () => {
    const el = audioRef.current;
    if (!el || !recording) return;

    if (isPlaying) {
      el.pause();
      setIsPlaying(false);
      return;
    }

    if (isLocked) return;

    try {
      if (!hasActiveRun) {
        el.currentTime = 0;
        if (isStrict && onIncrementPlay) {
          onIncrementPlay(audioKey);
        }
        setHasActiveRun(true);
      }
      await el.play();
      setIsPlaying(true);
    } catch {
      setLoadError(true);
      setIsPlaying(false);
    }
  };

  const handleSeek = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (isStrict || !audioRef.current) return;
    const nextTime = Number(e.target.value);
    audioRef.current.currentTime = nextTime;
    setCurrentTime(nextTime);
  };

  const handleReplayFromStart = async () => {
    if (isStrict || !audioRef.current) return;
    audioRef.current.currentTime = 0;
    setCurrentTime(0);
    await audioRef.current.play();
    setIsPlaying(true);
  };

  if (!recording) {
    return (
      <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-3 text-xs text-amber-800">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>
          Chưa có file audio (<code className="font-mono">{audioKey}</code>).
        </span>
      </div>
    );
  }

  const progressMax = duration || 1;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
      <audio
        ref={audioRef}
        src={recording.url}
        preload="metadata"
        onLoadedMetadata={(e) => {
          const d = e.currentTarget.duration;
          if (Number.isFinite(d) && d > 0) setDuration(d);
        }}
        onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
        onEnded={() => {
          setIsPlaying(false);
          setHasActiveRun(false);
        }}
        onError={() => {
          setLoadError(true);
          setIsPlaying(false);
        }}
      />

      <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
        <div className="flex min-w-0 items-center gap-1.5 text-xs font-medium text-slate-700">
          <Volume2 className="h-4 w-4 shrink-0 text-blue-600" />
          <span className="truncate">{label ?? audioKey}</span>
        </div>

        <div className="flex items-center gap-1.5">
          {!isStrict && (
            <>
              <select
                value={playbackRate}
                onChange={(e) => setPlaybackRate(Number(e.target.value))}
                className="rounded-md border border-slate-200 bg-slate-50 px-1.5 py-1 text-xs text-slate-700"
              >
                <option value={0.85}>0.85x</option>
                <option value={1}>1.0x</option>
                <option value={1.15}>1.15x</option>
                <option value={1.25}>1.25x</option>
              </select>
              <button
                type="button"
                onClick={handleReplayFromStart}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2 py-1 text-xs text-slate-600 active:bg-slate-100"
              >
                <RotateCcw className="h-3 w-3" />
                Lại
              </button>
            </>
          )}

          {isStrict ? (
            <span
              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                isLocked ? 'bg-rose-100 text-rose-700' : 'bg-blue-50 text-blue-700'
              }`}
            >
              {Math.min(playCount, maxReplays)}/{maxReplays} lượt
            </span>
          ) : (
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              Free
            </span>
          )}
        </div>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleTogglePlay}
          disabled={isLocked}
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-white transition ${
            isLocked
              ? 'cursor-not-allowed bg-slate-300'
              : 'bg-blue-600 active:scale-95 hover:bg-blue-700'
          }`}
          aria-label={isPlaying ? 'Tạm dừng' : 'Phát audio'}
        >
          {isPlaying ? <Pause className="h-5 w-5" /> : <Play className="ml-0.5 h-5 w-5" />}
        </button>

        <div className="flex flex-1 flex-col gap-1">
          <input
            type="range"
            min={0}
            max={progressMax}
            step={0.1}
            value={Math.min(currentTime, progressMax)}
            onChange={handleSeek}
            disabled={isStrict}
            className={`h-2 w-full accent-blue-600 ${
              isStrict ? 'cursor-not-allowed opacity-75' : 'cursor-pointer'
            }`}
          />
          <div className="flex justify-between font-mono text-[11px] text-slate-500">
            <span>{formatTime(currentTime)}</span>
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      {loadError && (
        <p className="mt-2 text-xs text-rose-600">
          Không tải được audio từ Cloudinary. Kiểm tra mạng hoặc link trong manifest.
        </p>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { AlertTriangle, Eye, EyeOff, ChevronDown, ChevronUp } from 'lucide-react';
import { AudioManifest, ExamMode, ListeningPart2Data } from '../../types/aptis';
import { getPart2AudioKey, resolveRecording } from '../../utils/examUtils';
import { AudioPlayer } from '../AudioPlayer';

interface Props {
  testPrefix: string;
  data: ListeningPart2Data;
  manifest: AudioManifest | null;
  mode: ExamMode;
  maxReplays: number;
  answers: Record<string, number>;
  playCounts: Record<string, number>;
  onSelect: (speakerLabel: string, optionId: number) => void;
  onIncrementPlay: (audioKey: string) => void;
}

export const ListeningPart2View: React.FC<Props> = ({
  testPrefix,
  data,
  manifest,
  mode,
  maxReplays,
  answers,
  playCounts,
  onSelect,
  onIncrementPlay,
}) => {
  const [showFreeInfo, setShowFreeInfo] = useState(false);
  const [showPool, setShowPool] = useState(true);

  const selectedValues = Object.values(answers);
  const duplicateIds = new Set(
    selectedValues.filter((val, idx) => selectedValues.indexOf(val) !== idx)
  );

  return (
    <div className="space-y-4">
      <div>
        <span className="inline-block rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
          Part 2 • Information Matching • {data.cefr_level}
        </span>
        <h2 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">
          Q14: {data.topic}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{data.instruction}</p>
      </div>

      {duplicateIds.size > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Bạn đang chọn trùng đáp án giữa hai Speaker (mỗi lựa chọn chỉ dùng 1 lần).</span>
        </div>
      )}

      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <button
          type="button"
          onClick={() => setShowPool((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-semibold uppercase tracking-wide text-slate-600"
        >
          <span>6 lựa chọn (dùng 4, dư 2)</span>
          {showPool ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showPool && (
          <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700 sm:grid sm:grid-cols-2 sm:gap-2 sm:space-y-0">
            {data.options_pool.map((opt) => (
              <li key={opt.option_id} className="flex gap-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5">
                <span className="font-bold text-indigo-700">{opt.option_id}.</span>
                <span>{opt.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="space-y-3.5">
        {data.speakers.map((sp, idx) => {
          const audioKey = getPart2AudioKey(testPrefix, idx);
          const recording = resolveRecording(manifest, audioKey);
          const chosen = answers[sp.speaker_label] ?? '';
          const isDup = typeof chosen === 'number' && duplicateIds.has(chosen);

          return (
            <div
              key={sp.speaker_label}
              className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
            >
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-slate-900">{sp.speaker_label}</h3>
                <span className="text-[11px] text-slate-500">
                  {sp.gender} • {sp.accent}
                </span>
              </div>

              <AudioPlayer
                audioKey={audioKey}
                recording={recording}
                label={sp.speaker_label}
                mode={mode}
                maxReplays={maxReplays}
                playCount={playCounts[audioKey] ?? 0}
                onIncrementPlay={onIncrementPlay}
              />

              <select
                value={chosen}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val) onSelect(sp.speaker_label, val);
                }}
                className={`min-h-[44px] w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 ${
                  isDup ? 'border-amber-400 bg-amber-50' : 'border-slate-300 bg-white'
                }`}
              >
                <option value="">-- Chọn đáp án cho {sp.speaker_label} --</option>
                {data.options_pool.map((opt) => (
                  <option key={opt.option_id} value={opt.option_id}>
                    {opt.option_id}. {opt.text}
                  </option>
                ))}
              </select>

              {mode === 'free' && showFreeInfo && (
                <div className="rounded-lg bg-emerald-50/80 p-3 text-xs text-slate-800">
                  <p className="leading-relaxed">{sp.transcript}</p>
                  <p className="mt-1.5 font-semibold text-emerald-900">
                    Đáp án: #{sp.correct_option_id} — "{sp.answer_evidence_quote}"
                  </p>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {mode === 'free' && (
        <button
          type="button"
          onClick={() => setShowFreeInfo((v) => !v)}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-800"
        >
          {showFreeInfo ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          {showFreeInfo ? 'Ẩn Transcript & Đáp án' : 'Xem Transcript & Đáp án (Free Mode)'}
        </button>
      )}
    </div>
  );
};

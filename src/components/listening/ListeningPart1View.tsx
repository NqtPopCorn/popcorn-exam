import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { AudioManifest, ExamMode, ListeningPart1Task, OptionLetter } from '../../types/aptis';
import { extractOptionLetter, getPart1AudioKey, resolveRecording } from '../../utils/examUtils';
import { AudioPlayer } from '../AudioPlayer';

interface Props {
  testPrefix: string;
  task: ListeningPart1Task;
  manifest: AudioManifest | null;
  mode: ExamMode;
  maxReplays: number;
  selectedOption?: OptionLetter;
  playCount: number;
  onSelect: (taskId: number, option: OptionLetter) => void;
  onIncrementPlay: (audioKey: string) => void;
}

export const ListeningPart1View: React.FC<Props> = ({
  testPrefix,
  task,
  manifest,
  mode,
  maxReplays,
  selectedOption,
  playCount,
  onSelect,
  onIncrementPlay,
}) => {
  const [showFreeInfo, setShowFreeInfo] = useState(false);
  const audioKey = getPart1AudioKey(testPrefix, task.task_id);
  const recording = resolveRecording(manifest, audioKey);

  return (
    <div className="space-y-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-block rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
            Part 1 • {task.cefr_level}
          </span>
          {task.speakers?.length > 0 && (
            <span className="text-[11px] text-slate-500">
              {task.speakers.map((s) => `${s.role ?? 'Speaker'} (${s.accent})`).join(' & ')}
            </span>
          )}
        </div>
        <h2 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">
          Question {task.task_id} of 17
        </h2>
      </div>

      <p className="rounded-xl bg-slate-100 px-3.5 py-3 text-sm leading-relaxed text-slate-700">
        {task.context_prompt}
      </p>

      <AudioPlayer
        audioKey={audioKey}
        recording={recording}
        label={`Recording ${String(task.task_id).padStart(2, '0')} — Q${task.task_id}`}
        mode={mode}
        maxReplays={maxReplays}
        playCount={playCount}
        onIncrementPlay={onIncrementPlay}
      />

      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <p className="mb-3.5 text-[15px] font-semibold text-slate-900">{task.question}</p>
        <div className="space-y-2.5">
          {task.options.map((optText, idx) => {
            const letter = extractOptionLetter(optText, idx);
            const isSelected = selectedOption === letter;
            return (
              <button
                key={letter}
                type="button"
                onClick={() => onSelect(task.task_id, letter)}
                className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3.5 py-3 text-left text-sm transition active:scale-[0.99] ${
                  isSelected
                    ? 'border-blue-600 bg-blue-50 font-semibold text-blue-900 ring-1 ring-blue-600'
                    : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                }`}
              >
                <span
                  className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                    isSelected
                      ? 'border-blue-600 bg-blue-600 text-white'
                      : 'border-slate-300 text-slate-600'
                  }`}
                >
                  {letter}
                </span>
                <span className="leading-snug">{optText.replace(/^[ABC]\.\s*/i, '')}</span>
              </button>
            );
          })}
        </div>
      </div>

      {mode === 'free' && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
          <button
            type="button"
            onClick={() => setShowFreeInfo((v) => !v)}
            className="flex min-h-[36px] items-center gap-2 text-xs font-semibold text-emerald-800"
          >
            {showFreeInfo ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showFreeInfo ? 'Ẩn Transcript & Đáp án' : 'Xem Transcript & Đáp án (Free Mode)'}
          </button>
          {showFreeInfo && (
            <div className="mt-2.5 space-y-2 border-t border-emerald-200 pt-2.5 text-sm text-slate-800">
              <p className="whitespace-pre-line leading-relaxed">{task.transcript}</p>
              <p className="text-xs font-semibold text-emerald-900">
                Đáp án: {task.correct_option} — "{task.answer_evidence_quote}"
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

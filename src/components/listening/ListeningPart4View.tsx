import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { AudioManifest, ExamMode, ListeningPart4Task, OptionLetter } from '../../types/aptis';
import { extractOptionLetter, getPart4AudioKey, resolveRecording } from '../../utils/examUtils';
import { AudioPlayer } from '../AudioPlayer';

interface Props {
  testPrefix: string;
  task: ListeningPart4Task;
  manifest: AudioManifest | null;
  mode: ExamMode;
  maxReplays: number;
  answers: Record<string, OptionLetter>;
  playCount: number;
  onSelect: (subQuestionId: string, option: OptionLetter) => void;
  onIncrementPlay: (audioKey: string) => void;
}

export const ListeningPart4View: React.FC<Props> = ({
  testPrefix,
  task,
  manifest,
  mode,
  maxReplays,
  answers,
  playCount,
  onSelect,
  onIncrementPlay,
}) => {
  const [showFreeInfo, setShowFreeInfo] = useState(false);
  const audioKey = getPart4AudioKey(testPrefix, task.task_id);
  const recording = resolveRecording(manifest, audioKey);

  return (
    <div className="space-y-4">
      <div>
        <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
          Part 4 • Monologue • {task.cefr_level}
        </span>
        <h2 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">
          Q{task.task_id}: {task.topic}
        </h2>
        <p className="text-xs text-slate-500">
          {task.speaker_role} ({task.gender}, {task.accent})
        </p>
      </div>

      <AudioPlayer
        audioKey={audioKey}
        recording={recording}
        label={`Recording ${task.task_id === 16 ? 19 : 20} — ${task.topic}`}
        mode={mode}
        maxReplays={maxReplays}
        playCount={playCount}
        onIncrementPlay={onIncrementPlay}
      />

      <div className="space-y-3.5">
        {task.questions.map((q) => {
          const selected = answers[q.sub_question_id];
          return (
            <div
              key={q.sub_question_id}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <p className="mb-3 text-[15px] font-semibold text-slate-900">
                <span className="mr-1.5 text-amber-700">{q.sub_question_id}</span>
                {q.question_text}
              </p>
              <div className="space-y-2">
                {q.options.map((optText, idx) => {
                  const letter = extractOptionLetter(optText, idx);
                  const isSelected = selected === letter;
                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => onSelect(q.sub_question_id, letter)}
                      className={`flex min-h-[48px] w-full items-center gap-3 rounded-xl border px-3.5 py-2.5 text-left text-sm transition active:scale-[0.99] ${
                        isSelected
                          ? 'border-amber-600 bg-amber-50 font-semibold text-amber-950 ring-1 ring-amber-600'
                          : 'border-slate-200 bg-white text-slate-800 hover:bg-slate-50'
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                          isSelected
                            ? 'border-amber-600 bg-amber-600 text-white'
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
          );
        })}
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
              <p className="leading-relaxed">{task.transcript}</p>
              <div className="space-y-1 border-t border-emerald-200 pt-2 text-xs text-emerald-900">
                {task.questions.map((q) => (
                  <p key={q.sub_question_id}>
                    <strong>{q.sub_question_id}: {q.correct_option}</strong> — "{q.answer_evidence_quote}"
                  </p>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

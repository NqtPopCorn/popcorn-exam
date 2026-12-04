import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { AudioManifest, ExamMode, ListeningPart3Data, Part3Choice } from '../../types/aptis';
import { getPart3AudioKey, resolveRecording } from '../../utils/examUtils';
import { AudioPlayer } from '../AudioPlayer';

interface Props {
  testPrefix: string;
  data: ListeningPart3Data;
  manifest: AudioManifest | null;
  mode: ExamMode;
  maxReplays: number;
  answers: Record<number, Part3Choice>;
  playCount: number;
  onSelect: (statementId: number, choice: Part3Choice) => void;
  onIncrementPlay: (audioKey: string) => void;
}

const CHOICES: Part3Choice[] = ['Man', 'Woman', 'Both'];

export const ListeningPart3View: React.FC<Props> = ({
  testPrefix,
  data,
  manifest,
  mode,
  maxReplays,
  answers,
  playCount,
  onSelect,
  onIncrementPlay,
}) => {
  const [showFreeInfo, setShowFreeInfo] = useState(false);
  const audioKey = getPart3AudioKey(testPrefix);
  const recording = resolveRecording(manifest, audioKey);

  return (
    <div className="space-y-4">
      <div>
        <span className="inline-block rounded-md bg-purple-100 px-2 py-0.5 text-[11px] font-semibold text-purple-800">
          Part 3 • Opinion Matching • {data.cefr_level}
        </span>
        <h2 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">
          Q15: {data.topic}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{data.instruction}</p>
      </div>

      <AudioPlayer
        audioKey={audioKey}
        recording={recording}
        label={`Hội thoại — ${data.participants.woman.name ?? 'Woman'} & ${data.participants.man.name ?? 'Man'}`}
        mode={mode}
        maxReplays={maxReplays}
        playCount={playCount}
        onIncrementPlay={onIncrementPlay}
      />

      <div className="space-y-3">
        {data.statements.map((st) => {
          const selected = answers[st.statement_id];
          return (
            <div
              key={st.statement_id}
              className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex gap-2 text-sm leading-snug text-slate-800">
                <span className="font-bold text-purple-700">{st.statement_id}.</span>
                <span>{st.statement_text}</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {CHOICES.map((choice) => {
                  const active = selected === choice;
                  return (
                    <button
                      key={choice}
                      type="button"
                      onClick={() => onSelect(st.statement_id, choice)}
                      className={`min-h-[42px] rounded-xl border text-xs font-bold transition active:scale-[0.98] ${
                        active
                          ? 'border-purple-600 bg-purple-600 text-white shadow-sm'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {choice}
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
            {showFreeInfo ? 'Ẩn Hội thoại & Đáp án' : 'Xem Hội thoại & Đáp án (Free Mode)'}
          </button>
          {showFreeInfo && (
            <div className="mt-2.5 space-y-3 border-t border-emerald-200 pt-2.5">
              <div className="space-y-1.5 text-sm">
                {data.dialogue_turns.map((turn, i) => (
                  <p key={i} className="leading-relaxed text-slate-800">
                    <span className="font-semibold text-purple-800">{turn.speaker}:</span> {turn.text}
                  </p>
                ))}
              </div>
              <div className="space-y-1 border-t border-emerald-200 pt-2 text-xs text-emerald-900">
                {data.statements.map((st) => (
                  <p key={st.statement_id}>
                    <strong>#{st.statement_id}: {st.correct_answer}</strong> — {st.answer_evidence_quote}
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

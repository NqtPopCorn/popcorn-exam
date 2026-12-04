import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { ExamMode, OptionLetter, ReadingPart1Data } from '../../types/aptis';

interface Props {
  data: ReadingPart1Data;
  mode: ExamMode;
  answers: Record<number, OptionLetter>;
  onSelect: (gapNumber: number, opt: OptionLetter) => void;
}

export const ReadingPart1View: React.FC<Props> = ({ data, mode, answers, onSelect }) => {
  const [showFreeInfo, setShowFreeInfo] = useState(false);

  // Render đoạn văn với chip inline hiển thị từ đã chọn tại (1) _____ .. (5) _____
  const renderTextWithInlineGaps = () => {
    const parts = data.text_with_gaps.split(/(\(\d+\)\s*_+)/g);
    return parts.map((chunk, idx) => {
      const match = chunk.match(/^\((\d+)\)\s*_+$/);
      if (!match) return <React.Fragment key={idx}>{chunk}</React.Fragment>;

      const gapNum = Number(match[1]);
      const gapObj = data.gaps.find((g) => g.gap_number === gapNum);
      const chosenLetter = answers[gapNum];
      const chosenWord = chosenLetter && gapObj ? gapObj.options[chosenLetter] : null;

      return (
        <span
          key={idx}
          className={`mx-0.5 inline-flex items-center rounded-md px-2 py-0.5 text-sm font-bold ${
            chosenWord
              ? 'bg-blue-100 text-blue-800'
              : 'border border-dashed border-slate-400 bg-slate-100 text-slate-600'
          }`}
        >
          ({gapNum}) {chosenWord ?? '_____'}
        </span>
      );
    });
  };

  return (
    <div className="space-y-4">
      <div>
        <span className="inline-block rounded-md bg-blue-100 px-2 py-0.5 text-[11px] font-semibold text-blue-800">
          Reading Part 1 • {data.cefr_level}
        </span>
        <h2 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">{data.topic}</h2>
        <p className="mt-1 text-xs text-slate-600">{data.instruction}</p>
      </div>

      {/* Example (0) */}
      <div className="rounded-xl border border-slate-200 bg-slate-100/80 px-3.5 py-2.5 text-xs text-slate-700">
        <strong>Example (0):</strong>{' '}
        {(['A', 'B', 'C'] as OptionLetter[]).map((l) => (
          <span
            key={l}
            className={`mr-2 inline-block rounded px-1.5 py-0.5 ${
              l === data.example_gap_0.correct_option
                ? 'bg-emerald-100 font-bold text-emerald-800'
                : 'text-slate-500'
            }`}
          >
            {l}. {data.example_gap_0.options[l]}
          </span>
        ))}
      </div>

      {/* Email / Note text */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 text-[15px] leading-7 text-slate-800 shadow-sm whitespace-pre-line">
        {renderTextWithInlineGaps()}
      </div>

      {/* 5 Gap pickers - Mobile-first pill buttons */}
      <div className="space-y-3">
        {data.gaps.map((gap) => {
          const chosen = answers[gap.gap_number];
          return (
            <div
              key={gap.gap_number}
              className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm"
            >
              <p className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-500">
                Chỗ trống ({gap.gap_number})
              </p>
              <div className="grid grid-cols-3 gap-2">
                {(['A', 'B', 'C'] as OptionLetter[]).map((letter) => {
                  const active = chosen === letter;
                  return (
                    <button
                      key={letter}
                      type="button"
                      onClick={() => onSelect(gap.gap_number, letter)}
                      className={`min-h-[44px] rounded-xl border px-2 py-2 text-center text-sm transition active:scale-[0.98] ${
                        active
                          ? 'border-blue-600 bg-blue-600 font-bold text-white shadow-sm'
                          : 'border-slate-200 bg-slate-50 font-medium text-slate-800 hover:bg-slate-100'
                      }`}
                    >
                      <span className="mr-1 text-xs opacity-75">{letter}.</span>
                      {gap.options[letter]}
                    </button>
                  );
                })}
              </div>
              {mode === 'free' && showFreeInfo && (
                <p className="mt-2 text-xs text-emerald-800">
                  <strong>Đáp án: {gap.correct_option} ({gap.options[gap.correct_option]})</strong> — {gap.distractor_notes}
                </p>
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
          {showFreeInfo ? 'Ẩn đáp án & giải thích' : 'Xem đáp án & giải thích (Free Mode)'}
        </button>
      )}
    </div>
  );
};

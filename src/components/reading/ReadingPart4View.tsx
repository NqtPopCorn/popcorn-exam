import React, { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp, Eye, EyeOff } from 'lucide-react';
import { ExamMode, ReadingPart4Data } from '../../types/aptis';

interface Props {
  data: ReadingPart4Data;
  mode: ExamMode;
  answers: Record<number, number>;
  onSelect: (paragraphNumber: number, headingId: number) => void;
}

export const ReadingPart4View: React.FC<Props> = ({ data, mode, answers, onSelect }) => {
  const [showHeadings, setShowHeadings] = useState(true);
  const [showFreeInfo, setShowFreeInfo] = useState(false);

  const selectedValues = Object.values(answers);
  const duplicateIds = new Set(
    selectedValues.filter((val, idx) => selectedValues.indexOf(val) !== idx)
  );

  return (
    <div className="space-y-4">
      <div>
        <span className="inline-block rounded-md bg-amber-100 px-2 py-0.5 text-[11px] font-semibold text-amber-900">
          Reading Part 4 • Long Text Headings • {data.cefr_level}
        </span>
        <h2 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">
          {data.article_title}
        </h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{data.instruction}</p>
      </div>

      {duplicateIds.size > 0 && (
        <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
          <AlertTriangle className="h-4 w-4 shrink-0" />
          <span>Bạn đang chọn trùng tiêu đề giữa hai đoạn văn (mỗi tiêu đề chỉ dùng 1 lần).</span>
        </div>
      )}

      {/* Bảng 8 tiêu đề (có thể thu gọn trên mobile) */}
      <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-sm">
        <button
          type="button"
          onClick={() => setShowHeadings((v) => !v)}
          className="flex w-full items-center justify-between text-xs font-bold uppercase tracking-wide text-slate-600"
        >
          <span>8 Tiêu đề (dùng 7, dư 1)</span>
          {showHeadings ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </button>
        {showHeadings && (
          <ul className="mt-2.5 space-y-1.5 text-xs text-slate-700 sm:grid sm:grid-cols-2 sm:gap-2 sm:space-y-0">
            {data.headings_pool.map((h) => {
              const used = selectedValues.includes(h.heading_id);
              return (
                <li
                  key={h.heading_id}
                  className={`flex gap-1.5 rounded-lg px-2.5 py-1.5 ${
                    used ? 'bg-amber-50 text-amber-900 line-through opacity-75' : 'bg-slate-50'
                  }`}
                >
                  <span className="font-bold text-amber-700">{h.heading_id}.</span>
                  <span>{h.text}</span>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Intro Paragraph 0 */}
      <div className="rounded-xl border border-slate-200 bg-slate-100/80 p-4">
        <span className="mb-1 inline-block rounded bg-slate-700 px-2 py-0.5 text-[11px] font-bold text-white">
          Đoạn 0 • Mở đầu (không chấm điểm)
        </span>
        <p className="mt-1 text-[15px] leading-relaxed text-slate-800">{data.intro_paragraph_0}</p>
      </div>

      {/* 7 Paragraphs */}
      <div className="space-y-4">
        {data.paragraphs.map((p) => {
          const chosen = answers[p.paragraph_number] ?? '';
          const isDup = typeof chosen === 'number' && duplicateIds.has(chosen);

          return (
            <div
              key={p.paragraph_number}
              className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="rounded-md bg-amber-600 px-2.5 py-0.5 text-xs font-bold text-white">
                  Đoạn {p.paragraph_number}
                </span>
              </div>

              <p className="text-[15px] leading-relaxed text-slate-800">{p.text}</p>

              <select
                value={chosen}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (val) onSelect(p.paragraph_number, val);
                }}
                className={`min-h-[44px] w-full rounded-xl border px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 ${
                  isDup ? 'border-amber-400 bg-amber-50' : 'border-slate-300 bg-white'
                }`}
              >
                <option value="">-- Chọn tiêu đề cho Đoạn {p.paragraph_number} --</option>
                {data.headings_pool.map((h) => (
                  <option key={h.heading_id} value={h.heading_id}>
                    {h.heading_id}. {h.text}
                  </option>
                ))}
              </select>

              {mode === 'free' && showFreeInfo && (
                <div className="rounded-lg bg-emerald-50/80 p-3 text-xs text-emerald-950">
                  <p>
                    <strong>Đáp án: #{p.correct_heading_id}</strong> —{' '}
                    {data.headings_pool.find((h) => h.heading_id === p.correct_heading_id)?.text}
                  </p>
                  <p className="mt-1 text-slate-700">Dẫn chứng: "{p.answer_evidence_quote}"</p>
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
          {showFreeInfo ? 'Ẩn đáp án & dẫn chứng' : 'Xem đáp án & dẫn chứng (Free Mode)'}
        </button>
      )}
    </div>
  );
};

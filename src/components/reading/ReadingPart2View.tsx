import React, { useState } from 'react';
import { ArrowDown, ArrowUp, Check, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { ExamMode, ReadingPart2Task, SentenceLabel } from '../../types/aptis';

interface Props {
  task: ReadingPart2Task;
  mode: ExamMode;
  order: SentenceLabel[];
  touched: boolean;
  onChangeOrder: (taskCode: string, nextOrder: SentenceLabel[]) => void;
}

export const ReadingPart2View: React.FC<Props> = ({
  task,
  mode,
  order,
  touched,
  onChangeOrder,
}) => {
  const [showFreeInfo, setShowFreeInfo] = useState(false);
  const sentMap = new Map(task.jumbled_sentences.map((s) => [s.label, s.text]));

  const moveItem = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= order.length) return;
    const next = [...order];
    [next[index], next[target]] = [next[target], next[index]];
    onChangeOrder(task.task_code, next);
  };

  const handleReset = () => {
    onChangeOrder(
      task.task_code,
      task.jumbled_sentences.map((s) => s.label)
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <span className="inline-block rounded-md bg-indigo-100 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">
            Reading Part {task.task_code} • Text Cohesion • {task.cefr_level}
          </span>
          <h2 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">{task.topic}</h2>
          <p className="mt-1 text-xs leading-relaxed text-slate-600">{task.instruction}</p>
        </div>

        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-600 active:bg-slate-100"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Đặt lại A–E
        </button>
      </div>

      {/* Câu 0 cố định */}
      <div className="rounded-xl border-2 border-indigo-200 bg-indigo-50/70 p-3.5">
        <div className="mb-1 flex items-center gap-2">
          <span className="rounded bg-indigo-600 px-2 py-0.5 text-[11px] font-bold text-white">
            0 • Cố định
          </span>
          <span className="text-[11px] font-medium text-indigo-800">Câu mở đầu đoạn văn</span>
        </div>
        <p className="text-sm leading-relaxed text-slate-900">{task.fixed_first_sentence}</p>
      </div>

      {/* 5 câu sắp xếp bằng nút Lên / Xuống (Tối ưu cho Mobile) */}
      <div className="space-y-2.5">
        {order.map((label, idx) => (
          <div
            key={label}
            className="flex items-stretch gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-sm"
          >
            <div className="flex flex-col items-center justify-center gap-1 pr-1">
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                {idx + 1}
              </span>
              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-slate-600">
                {label}
              </span>
            </div>

            <p className="flex-1 self-center text-sm leading-relaxed text-slate-800">
              {sentMap.get(label)}
            </p>

            <div className="flex flex-col justify-center gap-1.5 pl-1">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveItem(idx, -1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 active:bg-indigo-100 disabled:opacity-30"
                aria-label="Đưa câu lên"
              >
                <ArrowUp className="h-4 w-4" />
              </button>
              <button
                type="button"
                disabled={idx === order.length - 1}
                onClick={() => moveItem(idx, 1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-700 active:bg-indigo-100 disabled:opacity-30"
                aria-label="Đưa câu xuống"
              >
                <ArrowDown className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-100 px-3.5 py-2.5 text-xs">
        <span className="font-mono font-semibold text-slate-700">
          Thứ tự hiện tại: 0 → {order.join(' → ')}
        </span>
        {!touched ? (
          <button
            type="button"
            onClick={() => onChangeOrder(task.task_code, [...order])}
            className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1 font-semibold text-white"
          >
            <Check className="h-3.5 w-3.5" />
            Xác nhận thứ tự này
          </button>
        ) : (
          <span className="font-semibold text-emerald-700">✓ Đã lưu thứ tự</span>
        )}
      </div>

      {mode === 'free' && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5">
          <button
            type="button"
            onClick={() => setShowFreeInfo((v) => !v)}
            className="flex min-h-[36px] items-center gap-2 text-xs font-semibold text-emerald-800"
          >
            {showFreeInfo ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            {showFreeInfo ? 'Ẩn thứ tự đúng & mạch liên kết' : 'Xem thứ tự đúng & mạch liên kết (Free Mode)'}
          </button>
          {showFreeInfo && (
            <div className="mt-2.5 space-y-2 border-t border-emerald-200 pt-2.5 text-xs text-slate-800">
              <p className="font-bold text-emerald-900">
                Thứ tự chuẩn: 0 → {task.correct_order.join(' → ')}
              </p>
              {task.cohesion_chain_proof.map((p, i) => (
                <p key={i} className="leading-relaxed">
                  <strong>{p.transition}</strong> ({p.cohesion_device}): {p.explanation}
                </p>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

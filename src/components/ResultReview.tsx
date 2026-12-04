import React, { useMemo, useState } from 'react';
import { CheckCircle2, XCircle, RotateCcw, Home, ChevronDown, ChevronUp } from 'lucide-react';
import { AudioManifest, GradingSummary } from '../types/aptis';
import { resolveRecording } from '../utils/examUtils';
import { AudioPlayer } from './AudioPlayer';

interface ResultReviewProps {
  testLabel: string;
  summary: GradingSummary;
  manifest: AudioManifest | null;
  onRetry: () => void;
  onBackHome: () => void;
}

type FilterMode = 'all' | 'wrong' | 'p1' | 'p2' | 'p3' | 'p4';

export const ResultReview: React.FC<ResultReviewProps> = ({
  testLabel,
  summary,
  manifest,
  onRetry,
  onBackHome,
}) => {
  const [filter, setFilter] = useState<FilterMode>('all');
  const [openTexts, setOpenTexts] = useState<Record<string, boolean>>({});

  const filteredItems = useMemo(() => {
    return summary.items.filter((item) => {
      if (filter === 'wrong') return !item.isCorrect;
      if (filter === 'p1') return item.part === 1;
      if (filter === 'p2') return item.part === 2;
      if (filter === 'p3') return item.part === 3;
      if (filter === 'p4') return item.part === 4;
      return true;
    });
  }, [summary.items, filter]);

  return (
    <div className="mx-auto max-w-3xl space-y-5 px-3.5 py-6 sm:px-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wide text-blue-600">
              Kết quả {summary.skill === 'listening' ? 'Listening' : 'Reading'}
            </p>
            <h1 className="mt-0.5 text-xl font-bold text-slate-900">{testLabel}</h1>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 active:bg-slate-100"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Làm lại
            </button>
            <button
              type="button"
              onClick={onBackHome}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white active:bg-slate-800"
            >
              <Home className="h-3.5 w-3.5" />
              Trang chủ
            </button>
          </div>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-blue-50 p-3 text-center">
            <p className="text-[11px] font-medium text-blue-700">Đúng</p>
            <p className="mt-0.5 text-2xl font-bold text-blue-900">
              {summary.correctCount}
              <span className="text-sm font-normal text-blue-600">/{summary.totalItems}</span>
            </p>
          </div>
          <div className="rounded-xl bg-indigo-50 p-3 text-center">
            <p className="text-[11px] font-medium text-indigo-700">Thang 50</p>
            <p className="mt-0.5 text-2xl font-bold text-indigo-900">
              {summary.scaledScore}
              <span className="text-sm font-normal text-indigo-600">/50</span>
            </p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-3 text-center">
            <p className="text-[11px] font-medium text-emerald-700">CEFR</p>
            <p className="mt-0.5 text-2xl font-bold text-emerald-900">{summary.estimatedCefr}</p>
          </div>
        </div>

        <div className="mt-4 grid grid-cols-4 gap-2">
          {([1, 2, 3, 4] as const).map((p) => (
            <div key={p} className="rounded-xl border border-slate-200 py-2 text-center">
              <p className="text-[11px] text-slate-500">Part {p}</p>
              <p className="text-sm font-bold text-slate-800">
                {summary.byPart[p].correct}/{summary.byPart[p].total}
              </p>
            </div>
          ))}
        </div>
      </div>

      {/* Filter chips (horizontal scroll on small mobile) */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {(
          [
            ['all', `Tất cả (${summary.totalItems})`],
            ['wrong', `Sai (${summary.totalItems - summary.correctCount})`],
            ['p1', 'Part 1'],
            ['p2', 'Part 2'],
            ['p3', 'Part 3'],
            ['p4', 'Part 4'],
          ] as [FilterMode, string][]
        ).map(([key, text]) => (
          <button
            key={key}
            type="button"
            onClick={() => setFilter(key)}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filter === key
                ? 'bg-slate-900 text-white'
                : 'border border-slate-200 bg-white text-slate-700'
            }`}
          >
            {text}
          </button>
        ))}
      </div>

      <div className="space-y-3.5">
        {filteredItems.map((item) => {
          const recording = item.audioKey ? resolveRecording(manifest, item.audioKey) : null;
          const isOpen = Boolean(openTexts[item.id]);
          const hasExpandableText = Boolean(item.transcript || item.dialogueTurns);

          return (
            <div
              key={item.id}
              className={`rounded-2xl border bg-white p-4 shadow-sm ${
                item.isCorrect ? 'border-emerald-200' : 'border-rose-200'
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="text-[11px] font-bold uppercase text-slate-500">
                    {item.label}
                  </span>
                  <h3 className="mt-0.5 text-sm font-semibold text-slate-900">
                    {item.questionText}
                  </h3>
                </div>
                {item.isCorrect ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-800">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Đúng
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-800">
                    <XCircle className="h-3.5 w-3.5" /> Sai
                  </span>
                )}
              </div>

              <div className="mt-3 space-y-1 rounded-xl bg-slate-50 p-3 text-xs sm:grid sm:grid-cols-2 sm:gap-2 sm:space-y-0">
                <div>
                  <span className="text-slate-500">Bạn chọn: </span>
                  <span className={`font-bold ${item.isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                    {item.userAnswer ?? '(Chưa chọn)'}
                  </span>
                </div>
                <div>
                  <span className="text-slate-500">Đáp án đúng: </span>
                  <span className="font-bold text-emerald-700">{item.correctAnswer}</span>
                </div>
              </div>

              {item.audioKey && (
                <div className="mt-3">
                  <AudioPlayer
                    audioKey={item.audioKey}
                    recording={recording}
                    label={`Nghe lại (${item.audioKey})`}
                    mode="free"
                    unlimited
                  />
                </div>
              )}

              <div className="mt-3 space-y-1.5 rounded-xl border border-blue-100 bg-blue-50/50 p-3 text-xs leading-relaxed text-slate-800">
                <p>
                  <strong className="text-blue-900">Bằng chứng:</strong> "{item.evidenceQuote}"
                </p>
                {item.explanation && (
                  <p>
                    <strong className="text-blue-900">Phân tích:</strong> {item.explanation}
                  </p>
                )}
                <p>
                  <strong className="text-blue-900">Bẫy / Lưu ý:</strong> {item.distractorNotes}
                </p>
              </div>

              {hasExpandableText && (
                <>
                  <button
                    type="button"
                    onClick={() => setOpenTexts((prev) => ({ ...prev, [item.id]: !prev[item.id] }))}
                    className="mt-2.5 inline-flex items-center gap-1 text-xs font-semibold text-slate-600"
                  >
                    {isOpen ? (
                      <>
                        <ChevronUp className="h-4 w-4" /> Ẩn văn bản gốc
                      </>
                    ) : (
                      <>
                        <ChevronDown className="h-4 w-4" /> Xem văn bản gốc / Transcript
                      </>
                    )}
                  </button>

                  {isOpen && (
                    <div className="mt-2 rounded-xl border border-slate-200 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                      {item.dialogueTurns ? (
                        <div className="space-y-1.5">
                          {item.dialogueTurns.map((t, idx) => (
                            <p key={idx}>
                              <strong className="text-slate-900">{t.speaker}:</strong> {t.text}
                            </p>
                          ))}
                        </div>
                      ) : (
                        <p className="whitespace-pre-line">{item.transcript}</p>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};

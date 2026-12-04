import React, { useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { ExamMode, PersonLetter, ReadingPart3Data } from '../../types/aptis';

interface Props {
  data: ReadingPart3Data;
  mode: ExamMode;
  answers: Record<number, PersonLetter>;
  onSelect: (statementNumber: number, person: PersonLetter) => void;
}

const PERSONS: PersonLetter[] = ['A', 'B', 'C', 'D'];

export const ReadingPart3View: React.FC<Props> = ({ data, mode, answers, onSelect }) => {
  const [activeTab, setActiveTab] = useState<PersonLetter | 'ALL'>('A');
  const [showFreeInfo, setShowFreeInfo] = useState(false);

  return (
    <div className="space-y-4">
      <div>
        <span className="inline-block rounded-md bg-purple-100 px-2 py-0.5 text-[11px] font-semibold text-purple-800">
          Reading Part 3 • Opinion Matching • {data.cefr_level}
        </span>
        <h2 className="mt-1 text-base font-bold text-slate-900 sm:text-lg">{data.topic}</h2>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">{data.instruction}</p>
      </div>

      {/* Mobile-first Tabbed Reader để không phải cuộn quá xa */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="grid grid-cols-5 border-b border-slate-200 p-1.5 gap-1">
          {PERSONS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setActiveTab(p)}
              className={`min-h-[38px] rounded-lg text-xs font-bold transition ${
                activeTab === p
                  ? 'bg-purple-600 text-white'
                  : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              Person {p}
            </button>
          ))}
          <button
            type="button"
            onClick={() => setActiveTab('ALL')}
            className={`min-h-[38px] rounded-lg text-xs font-bold transition ${
              activeTab === 'ALL'
                ? 'bg-slate-900 text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            Tất cả
          </button>
        </div>

        <div className="space-y-3 p-4">
          {data.persons
            .filter((p) => activeTab === 'ALL' || p.person_id === activeTab)
            .map((person) => (
              <div key={person.person_id} className="space-y-1">
                <p className="text-xs font-bold uppercase text-purple-700">
                  Person {person.person_id}
                </p>
                <p className="text-[15px] leading-relaxed text-slate-800">{person.text}</p>
              </div>
            ))}
        </div>
      </div>

      {/* 7 Statements */}
      <div className="space-y-3">
        {data.statements.map((st) => {
          const chosen = answers[st.statement_number];
          return (
            <div
              key={st.statement_number}
              className="space-y-3 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <div className="flex gap-2 text-sm leading-snug text-slate-800">
                <span className="font-bold text-purple-700">{st.statement_number}.</span>
                <span>{st.statement_text}</span>
              </div>

              <div className="grid grid-cols-4 gap-2">
                {PERSONS.map((p) => {
                  const active = chosen === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => onSelect(st.statement_number, p)}
                      className={`min-h-[42px] rounded-xl border text-sm font-bold transition active:scale-[0.98] ${
                        active
                          ? 'border-purple-600 bg-purple-600 text-white shadow-sm'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100'
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>

              {mode === 'free' && showFreeInfo && (
                <div className="rounded-lg bg-emerald-50/80 p-2.5 text-xs text-emerald-950">
                  <strong>Đáp án: Person {st.correct_person}</strong> — "{st.answer_evidence_quote}"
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

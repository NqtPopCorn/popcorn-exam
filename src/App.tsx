import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Clock,
  Flag,
  Headphones,
  LayoutGrid,
  PlayCircle,
  RotateCcw,
  ShieldCheck,
  Unlock,
  X,
} from 'lucide-react';
import {
  AptisListeningTest,
  AptisReadingTest,
  AudioManifest,
  ExamMode,
  ListeningAnswers,
  OptionLetter,
  Part3Choice,
  PersonLetter,
  SavedListeningState,
  SavedReadingState,
  SentenceLabel,
  SkillType,
  TestCatalogItem,
} from './types/aptis';
import {
  TEST_CATALOG,
  countListeningAnswered,
  countReadingAnswered,
  createInitialReadingAnswers,
  gradeListeningTest,
  gradeReadingTest,
  isListeningTaskAnswered,
  isReadingStepComplete,
} from './utils/examUtils';
import { ListeningPart1View } from './components/listening/ListeningPart1View';
import { ListeningPart2View } from './components/listening/ListeningPart2View';
import { ListeningPart3View } from './components/listening/ListeningPart3View';
import { ListeningPart4View } from './components/listening/ListeningPart4View';
import { ReadingPart1View } from './components/reading/ReadingPart1View';
import { ReadingPart2View } from './components/reading/ReadingPart2View';
import { ReadingPart3View } from './components/reading/ReadingPart3View';
import { ReadingPart4View } from './components/reading/ReadingPart4View';
import { ResultReview } from './components/ResultReview';

const STORAGE_PREFIX = 'aptis_poc_v2_';

type ActiveExamState = SavedListeningState | SavedReadingState;

function createEmptyListeningAnswers(): ListeningAnswers {
  return { part1: {}, part2: {}, part3: {}, part4: {} };
}

function loadSavedState(testId: string): ActiveExamState | null {
  try {
    const raw = localStorage.getItem(STORAGE_PREFIX + testId);
    return raw ? (JSON.parse(raw) as ActiveExamState) : null;
  } catch {
    return null;
  }
}

function saveState(state: ActiveExamState) {
  try {
    localStorage.setItem(STORAGE_PREFIX + state.testId, JSON.stringify(state));
  } catch {
    // ignore
  }
}

function clearSavedState(testId: string) {
  localStorage.removeItem(STORAGE_PREFIX + testId);
}

function formatTimer(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const READING_STEPS = [
  { step: 1, short: 'P1', title: 'Part 1: Điền từ (5 câu)' },
  { step: 2, short: '2A', title: 'Part 2A: Sắp xếp câu (5 câu)' },
  { step: 3, short: '2B', title: 'Part 2B: Sắp xếp câu (5 câu)' },
  { step: 4, short: 'P3', title: 'Part 3: Nối quan điểm (7 câu)' },
  { step: 5, short: 'P4', title: 'Part 4: Nối tiêu đề (7 câu)' },
];

interface CatalogStatus {
  hasTestJson: boolean;
  audioCount?: number;
  saved: ActiveExamState | null;
}

export default function App() {
  const [homeSkillTab, setHomeSkillTab] = useState<SkillType>('listening');
  const [selectedMode, setSelectedMode] = useState<ExamMode>('free');
  const [activeCatalog, setActiveCatalog] = useState<TestCatalogItem | null>(null);
  const [listeningData, setListeningData] = useState<AptisListeningTest | null>(null);
  const [readingData, setReadingData] = useState<AptisReadingTest | null>(null);
  const [manifest, setManifest] = useState<AudioManifest | null>(null);
  const [examState, setExamState] = useState<ActiveExamState | null>(null);

  const [loading, setLoading] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [catalogStatus, setCatalogStatus] = useState<Record<string, CatalogStatus>>({});
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const refreshCatalogStatus = async () => {
    const next: Record<string, CatalogStatus> = {};
    for (const item of TEST_CATALOG) {
      let hasTestJson = false;
      let audioCount: number | undefined = item.skill === 'listening' ? 0 : undefined;

      try {
        const res = await fetch(item.testJsonPath, { method: 'HEAD' });
        hasTestJson = res.ok;
      } catch {
        hasTestJson = false;
      }

      if (item.manifestPath) {
        try {
          const mRes = await fetch(item.manifestPath);
          if (mRes.ok) {
            const m = (await mRes.json()) as AudioManifest;
            audioCount = Object.keys(m.recordings ?? {}).length;
          }
        } catch {
          audioCount = 0;
        }
      }

      next[item.id] = {
        hasTestJson,
        audioCount,
        saved: loadSavedState(item.id),
      };
    }
    setCatalogStatus(next);
  };

  useEffect(() => {
    if (!activeCatalog) {
      refreshCatalogStatus();
    }
  }, [activeCatalog]);

  useEffect(() => {
    if (examState) saveState(examState);
  }, [examState]);

  // Timer chỉ chạy ở Strict Mode
  useEffect(() => {
    if (!examState || examState.submitted || examState.mode !== 'strict') return;
    if (examState.remainingSeconds <= 0) {
      setExamState((prev) =>
        prev ? { ...prev, submitted: true, submittedAt: new Date().toISOString() } : prev
      );
      return;
    }
    const timer = window.setInterval(() => {
      setExamState((prev) => {
        if (!prev || prev.submitted || prev.mode !== 'strict') return prev;
        return { ...prev, remainingSeconds: Math.max(0, prev.remainingSeconds - 1) };
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [examState?.submitted, examState?.mode, examState?.testId]);

  const startTest = async (item: TestCatalogItem, forceReset = false) => {
    setLoading(true);
    setLoadError(null);
    try {
      const testRes = await fetch(item.testJsonPath);
      if (!testRes.ok) {
        throw new Error(
          `Chưa có file đề thi tại "${item.testJsonPath}". Hãy copy file JSON vào thư mục public/data/.`
        );
      }

      if (forceReset) clearSavedState(item.id);
      const existing = forceReset ? null : loadSavedState(item.id);

      if (item.skill === 'listening') {
        const parsedTest = (await testRes.json()) as AptisListeningTest;
        let parsedManifest: AudioManifest | null = null;
        if (item.manifestPath) {
          try {
            const mRes = await fetch(item.manifestPath);
            if (mRes.ok) parsedManifest = (await mRes.json()) as AudioManifest;
          } catch {
            parsedManifest = null;
          }
        }

        const initialState: SavedListeningState =
          existing && existing.skill === 'listening'
            ? existing
            : {
              skill: 'listening',
              testId: item.id,
              mode: selectedMode,
              answers: createEmptyListeningAnswers(),
              playCounts: {},
              flaggedTasks: [],
              remainingSeconds: (parsedTest.metadata.time_limit_minutes || 40) * 60,
              currentTaskId: 1,
              submitted: false,
            };

        setListeningData(parsedTest);
        setReadingData(null);
        setManifest(parsedManifest);
        setActiveCatalog(item);
        setExamState(initialState);
      } else {
        const parsedTest = (await testRes.json()) as AptisReadingTest;
        const initialState: SavedReadingState =
          existing && existing.skill === 'reading'
            ? existing
            : {
              skill: 'reading',
              testId: item.id,
              mode: selectedMode,
              answers: createInitialReadingAnswers(parsedTest),
              flaggedSteps: [],
              remainingSeconds: (parsedTest.metadata.time_limit_minutes || 35) * 60,
              currentStep: 1,
              submitted: false,
            };

        setReadingData(parsedTest);
        setListeningData(null);
        setManifest(null);
        setActiveCatalog(item);
        setExamState(initialState);
      }
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu đề thi.');
    } finally {
      setLoading(false);
    }
  };

  // Swap tức thì giữa Strict và Free mode ngay trong bài thi
  const handleSwapMode = () => {
    setExamState((prev) => {
      if (!prev || prev.submitted) return prev;
      return {
        ...prev,
        mode: prev.mode === 'strict' ? 'free' : 'strict',
      };
    });
  };

  const handleExitHome = () => {
    setActiveCatalog(null);
    setExamState(null);
    setMobileNavOpen(false);
  };

  const handleRetry = () => {
    if (!activeCatalog) return;
    clearSavedState(activeCatalog.id);
    if (activeCatalog.skill === 'listening' && listeningData) {
      setExamState({
        skill: 'listening',
        testId: activeCatalog.id,
        mode: selectedMode,
        answers: createEmptyListeningAnswers(),
        playCounts: {},
        flaggedTasks: [],
        remainingSeconds: (listeningData.metadata.time_limit_minutes || 40) * 60,
        currentTaskId: 1,
        submitted: false,
      });
    } else if (activeCatalog.skill === 'reading' && readingData) {
      setExamState({
        skill: 'reading',
        testId: activeCatalog.id,
        mode: selectedMode,
        answers: createInitialReadingAnswers(readingData),
        flaggedSteps: [],
        remainingSeconds: (readingData.metadata.time_limit_minutes || 35) * 60,
        currentStep: 1,
        submitted: false,
      });
    }
  };

  const gradingSummary = useMemo(() => {
    if (!examState?.submitted || !activeCatalog) return null;
    if (examState.skill === 'listening' && listeningData) {
      return gradeListeningTest(activeCatalog.prefix, listeningData, examState.answers);
    }
    if (examState.skill === 'reading' && readingData) {
      return gradeReadingTest(readingData, examState.answers);
    }
    return null;
  }, [examState, activeCatalog, listeningData, readingData]);

  // =================== HOME SCREEN (MOBILE-FIRST) ===================
  if (!activeCatalog || !examState) {
    const visibleCatalog = TEST_CATALOG.filter((c) => c.skill === homeSkillTab);

    return (
      <div className="mx-auto max-w-3xl px-3.5 py-6 sm:px-6 sm:py-10">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-blue-600 text-white shadow-sm">
            {homeSkillTab === 'listening' ? (
              <Headphones className="h-6 w-6" />
            ) : (
              <BookOpen className="h-6 w-6" />
            )}
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 sm:text-2xl">
              APTIS ESOL General POC
            </h1>
            <p className="text-xs text-slate-500 sm:text-sm">
              Mobile-first • Listening & Reading • Strict / Free Mode
            </p>
          </div>
        </div>

        {/* Skill Switcher */}
        <div className="mb-4 grid grid-cols-2 gap-1.5 rounded-2xl bg-slate-200/70 p-1.5">
          <button
            type="button"
            onClick={() => setHomeSkillTab('listening')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-sm font-bold transition ${homeSkillTab === 'listening'
                ? 'bg-white text-blue-700 shadow-sm'
                : 'text-slate-600'
              }`}
          >
            <Headphones className="h-4 w-4" />
            Listening
          </button>
          <button
            type="button"
            onClick={() => setHomeSkillTab('reading')}
            className={`flex min-h-[44px] items-center justify-center gap-2 rounded-xl text-sm font-bold transition ${homeSkillTab === 'reading'
                ? 'bg-white text-indigo-700 shadow-sm'
                : 'text-slate-600'
              }`}
          >
            <BookOpen className="h-4 w-4" />
            Reading
          </button>
        </div>

        {/* Mode Selector */}
        <div className="mb-5 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
          <p className="mb-2.5 text-[11px] font-bold uppercase tracking-wide text-slate-500">
            Chế độ mặc định (có thể đổi ngay khi đang làm bài)
          </p>
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() => setSelectedMode('strict')}
              className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${selectedMode === 'strict'
                  ? 'border-blue-600 bg-blue-50 ring-1 ring-blue-600'
                  : 'border-slate-200'
                }`}
            >
              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <ShieldCheck className="h-4 w-4 text-blue-600" />
                Strict Mode
              </div>
              <p className="text-[11px] leading-snug text-slate-600">
                Bấm giờ thi thật, khóa tua & giới hạn 2 lượt nghe, ẩn đáp án.
              </p>
            </button>

            <button
              type="button"
              onClick={() => setSelectedMode('free')}
              className={`flex flex-col items-start gap-1 rounded-xl border p-3 text-left transition ${selectedMode === 'free'
                  ? 'border-emerald-600 bg-emerald-50 ring-1 ring-emerald-600'
                  : 'border-slate-200'
                }`}
            >
              <div className="flex items-center gap-1.5 text-sm font-bold text-slate-900">
                <Unlock className="h-4 w-4 text-emerald-600" />
                Free Mode
              </div>
              <p className="text-[11px] leading-snug text-slate-600">
                Dừng giờ, nghe/tua thoải mái, xem nhanh đáp án & transcript.
              </p>
            </button>
          </div>
        </div>

        {loadError && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{loadError}</span>
          </div>
        )}

        {/* Test List */}
        <div className="grid gap-3.5 sm:grid-cols-2">
          {visibleCatalog.map((item) => {
            const st = catalogStatus[item.id];
            const saved = st?.saved;

            return (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 shadow-sm"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="rounded-md bg-slate-100 px-2 py-0.5 font-mono text-[11px] font-bold text-slate-700">
                      {item.prefix}
                    </span>
                    {item.skill === 'listening' ? (
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${(st?.audioCount ?? 0) === 20
                            ? 'bg-emerald-100 text-emerald-800'
                            : 'bg-amber-100 text-amber-800'
                          }`}
                      >
                        Audio: {st?.audioCount ?? 0}/20
                      </span>
                    ) : (
                      <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                        35 phút • 29 câu
                      </span>
                    )}
                  </div>

                  <h2 className="mt-2.5 text-base font-bold text-slate-900">{item.label}</h2>

                  <div className="mt-1.5 space-y-0.5 text-xs text-slate-500">
                    <p>
                      JSON đề:{' '}
                      {st?.hasTestJson ? (
                        <span className="font-semibold text-emerald-700">Sẵn sàng</span>
                      ) : (
                        <span className="font-semibold text-rose-600">Chưa có trong public/data/</span>
                      )}
                    </p>
                    {saved && (
                      <p className="font-medium text-blue-700">
                        {saved.submitted
                          ? 'Đã nộp bài'
                          : `Đang làm dở (${saved.mode === 'strict' ? 'Strict' : 'Free'})`}
                      </p>
                    )}
                  </div>
                </div>

                <div className="mt-4 flex gap-2">
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => startTest(item, false)}
                    className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white active:scale-[0.99] hover:bg-blue-700 disabled:opacity-50"
                  >
                    <PlayCircle className="h-4 w-4" />
                    {saved ? (saved.submitted ? 'Xem kết quả' : 'Tiếp tục') : 'Bắt đầu'}
                  </button>
                  {saved && (
                    <button
                      type="button"
                      onClick={() => startTest(item, true)}
                      className="inline-flex min-h-[44px] w-11 items-center justify-center rounded-xl border border-slate-200 text-slate-600 active:bg-slate-100"
                      title="Làm lại từ đầu"
                    >
                      <RotateCcw className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // =================== RESULT SCREEN ===================
  if (examState.submitted && gradingSummary) {
    return (
      <ResultReview
        testLabel={activeCatalog.label}
        summary={gradingSummary}
        manifest={manifest}
        onRetry={handleRetry}
        onBackHome={handleExitHome}
      />
    );
  }

  // =================== RUNNER SHARED VALUES ===================
  const isListening = examState.skill === 'listening' && Boolean(listeningData);
  const totalItems = isListening ? 25 : readingData?.metadata.total_scored_items ?? 29;
  const answeredCount = isListening
    ? countListeningAnswered((examState as SavedListeningState).answers)
    : readingData
      ? countReadingAnswered((examState as SavedReadingState).answers, readingData)
      : 0;

  const currentIdx = isListening
    ? (examState as SavedListeningState).currentTaskId
    : (examState as SavedReadingState).currentStep;
  const maxIdx = isListening ? 17 : 5;

  const isFlagged = isListening
    ? (examState as SavedListeningState).flaggedTasks.includes(currentIdx)
    : (examState as SavedReadingState).flaggedSteps.includes(currentIdx);

  const handleNavigate = (nextIdx: number) => {
    const clamped = Math.max(1, Math.min(maxIdx, nextIdx));
    setExamState((prev) => {
      if (!prev) return prev;
      if (prev.skill === 'listening') return { ...prev, currentTaskId: clamped };
      return { ...prev, currentStep: clamped };
    });
    setMobileNavOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleFlag = () => {
    setExamState((prev) => {
      if (!prev) return prev;
      if (prev.skill === 'listening') {
        const exists = prev.flaggedTasks.includes(prev.currentTaskId);
        return {
          ...prev,
          flaggedTasks: exists
            ? prev.flaggedTasks.filter((id) => id !== prev.currentTaskId)
            : [...prev.flaggedTasks, prev.currentTaskId],
        };
      }
      const exists = prev.flaggedSteps.includes(prev.currentStep);
      return {
        ...prev,
        flaggedSteps: exists
          ? prev.flaggedSteps.filter((id) => id !== prev.currentStep)
          : [...prev.flaggedSteps, prev.currentStep],
      };
    });
  };

  const handleSubmit = () => {
    const msg =
      answeredCount < totalItems
        ? `Bạn mới trả lời ${answeredCount}/${totalItems} câu. Nộp bài ngay bây giờ?`
        : `Đã hoàn thành ${totalItems}/${totalItems} câu. Xác nhận nộp bài?`;
    if (window.confirm(msg)) {
      setExamState((prev) =>
        prev ? { ...prev, submitted: true, submittedAt: new Date().toISOString() } : prev
      );
    }
  };

  const renderNavigatorContent = () => {
    if (isListening && listeningData && examState.skill === 'listening') {
      return (
        <div className="space-y-3">
          {[
            { title: 'Part 1 (Q1–Q13)', ids: Array.from({ length: 13 }, (_, i) => i + 1) },
            { title: 'Part 2 (Q14)', ids: [14] },
            { title: 'Part 3 (Q15)', ids: [15] },
            { title: 'Part 4 (Q16–Q17)', ids: [16, 17] },
          ].map((group) => (
            <div key={group.title}>
              <p className="mb-1.5 text-[11px] font-bold text-slate-400">{group.title}</p>
              <div className="grid grid-cols-5 gap-1.5">
                {group.ids.map((id) => {
                  const active = id === examState.currentTaskId;
                  const done = isListeningTaskAnswered(id, examState.answers, listeningData);
                  const flagged = examState.flaggedTasks.includes(id);
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => handleNavigate(id)}
                      className={`relative flex h-10 items-center justify-center rounded-xl border text-xs font-bold transition ${active
                          ? 'border-blue-600 bg-blue-600 text-white'
                          : done
                            ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                            : 'border-slate-200 bg-white text-slate-700'
                        }`}
                    >
                      {id}
                      {flagged && (
                        <span className="absolute -right-1 -top-1 h-2.5 w-2.5 rounded-full bg-amber-500 ring-2 ring-white" />
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (readingData && examState.skill === 'reading') {
      return (
        <div className="space-y-2">
          {READING_STEPS.map((item) => {
            const active = item.step === examState.currentStep;
            const done = isReadingStepComplete(item.step, examState.answers, readingData);
            const flagged = examState.flaggedSteps.includes(item.step);
            return (
              <button
                key={item.step}
                type="button"
                onClick={() => handleNavigate(item.step)}
                className={`flex min-h-[44px] w-full items-center justify-between rounded-xl border px-3 py-2 text-left text-xs font-semibold transition ${active
                    ? 'border-indigo-600 bg-indigo-600 text-white'
                    : done
                      ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                      : 'border-slate-200 bg-white text-slate-700'
                  }`}
              >
                <span>{item.title}</span>
                <span className="flex items-center gap-1.5">
                  {flagged && <Flag className="h-3.5 w-3.5 text-amber-500" />}
                  {done && !active && <span>✓</span>}
                </span>
              </button>
            );
          })}
        </div>
      );
    }
    return null;
  };

  const renderMainContent = () => {
    if (isListening && listeningData && examState.skill === 'listening') {
      const tid = examState.currentTaskId;
      const maxReplays = listeningData.metadata.max_replays || 2;
      const onIncrementPlay = (audioKey: string) =>
        setExamState((prev) =>
          prev && prev.skill === 'listening'
            ? {
              ...prev,
              playCounts: { ...prev.playCounts, [audioKey]: (prev.playCounts[audioKey] ?? 0) + 1 },
            }
            : prev
        );

      if (tid >= 1 && tid <= 13) {
        const task = listeningData.part_1.find((t) => t.task_id === tid);
        if (!task) return null;
        const audioKey = `${activeCatalog.prefix}_r${String(tid).padStart(2, '0')}_p1_q${String(
          tid
        ).padStart(2, '0')}`;
        return (
          <ListeningPart1View
            testPrefix={activeCatalog.prefix}
            task={task}
            manifest={manifest}
            mode={examState.mode}
            maxReplays={maxReplays}
            selectedOption={examState.answers.part1[tid]}
            playCount={examState.playCounts[audioKey] ?? 0}
            onSelect={(id, opt: OptionLetter) =>
              setExamState((prev) =>
                prev && prev.skill === 'listening'
                  ? { ...prev, answers: { ...prev.answers, part1: { ...prev.answers.part1, [id]: opt } } }
                  : prev
              )
            }
            onIncrementPlay={onIncrementPlay}
          />
        );
      }

      if (tid === 14) {
        return (
          <ListeningPart2View
            testPrefix={activeCatalog.prefix}
            data={listeningData.part_2}
            manifest={manifest}
            mode={examState.mode}
            maxReplays={maxReplays}
            answers={examState.answers.part2}
            playCounts={examState.playCounts}
            onSelect={(sp, optId) =>
              setExamState((prev) =>
                prev && prev.skill === 'listening'
                  ? { ...prev, answers: { ...prev.answers, part2: { ...prev.answers.part2, [sp]: optId } } }
                  : prev
              )
            }
            onIncrementPlay={onIncrementPlay}
          />
        );
      }

      if (tid === 15) {
        const audioKey = `${activeCatalog.prefix}_r18_p3_q15`;
        return (
          <ListeningPart3View
            testPrefix={activeCatalog.prefix}
            data={listeningData.part_3}
            manifest={manifest}
            mode={examState.mode}
            maxReplays={maxReplays}
            answers={examState.answers.part3}
            playCount={examState.playCounts[audioKey] ?? 0}
            onSelect={(stId, choice: Part3Choice) =>
              setExamState((prev) =>
                prev && prev.skill === 'listening'
                  ? { ...prev, answers: { ...prev.answers, part3: { ...prev.answers.part3, [stId]: choice } } }
                  : prev
              )
            }
            onIncrementPlay={onIncrementPlay}
          />
        );
      }

      const p4 = listeningData.part_4.find((t) => t.task_id === tid);
      if (p4) {
        const audioKey = `${activeCatalog.prefix}_r${tid === 16 ? 19 : 20}_p4_q${tid}`;
        return (
          <ListeningPart4View
            testPrefix={activeCatalog.prefix}
            task={p4}
            manifest={manifest}
            mode={examState.mode}
            maxReplays={maxReplays}
            answers={examState.answers.part4}
            playCount={examState.playCounts[audioKey] ?? 0}
            onSelect={(subId, opt: OptionLetter) =>
              setExamState((prev) =>
                prev && prev.skill === 'listening'
                  ? { ...prev, answers: { ...prev.answers, part4: { ...prev.answers.part4, [subId]: opt } } }
                  : prev
              )
            }
            onIncrementPlay={onIncrementPlay}
          />
        );
      }
    }

    if (readingData && examState.skill === 'reading') {
      const step = examState.currentStep;
      if (step === 1) {
        return (
          <ReadingPart1View
            data={readingData.part_1}
            mode={examState.mode}
            answers={examState.answers.part1}
            onSelect={(gapNum, opt) =>
              setExamState((prev) =>
                prev && prev.skill === 'reading'
                  ? { ...prev, answers: { ...prev.answers, part1: { ...prev.answers.part1, [gapNum]: opt } } }
                  : prev
              )
            }
          />
        );
      }

      if (step === 2 || step === 3) {
        const task = readingData.part_2[step - 2];
        if (!task) return null;
        return (
          <ReadingPart2View
            task={task}
            mode={examState.mode}
            order={examState.answers.part2[task.task_code] ?? task.jumbled_sentences.map((s) => s.label)}
            touched={Boolean(examState.answers.part2Touched[task.task_code])}
            onChangeOrder={(code, nextOrder: SentenceLabel[]) =>
              setExamState((prev) =>
                prev && prev.skill === 'reading'
                  ? {
                    ...prev,
                    answers: {
                      ...prev.answers,
                      part2: { ...prev.answers.part2, [code]: nextOrder },
                      part2Touched: { ...prev.answers.part2Touched, [code]: true },
                    },
                  }
                  : prev
              )
            }
          />
        );
      }

      if (step === 4) {
        return (
          <ReadingPart3View
            data={readingData.part_3}
            mode={examState.mode}
            answers={examState.answers.part3}
            onSelect={(stNum, person: PersonLetter) =>
              setExamState((prev) =>
                prev && prev.skill === 'reading'
                  ? { ...prev, answers: { ...prev.answers, part3: { ...prev.answers.part3, [stNum]: person } } }
                  : prev
              )
            }
          />
        );
      }

      if (step === 5) {
        return (
          <ReadingPart4View
            data={readingData.part_4}
            mode={examState.mode}
            answers={examState.answers.part4}
            onSelect={(pNum, hId) =>
              setExamState((prev) =>
                prev && prev.skill === 'reading'
                  ? { ...prev, answers: { ...prev.answers, part4: { ...prev.answers.part4, [pNum]: hId } } }
                  : prev
              )
            }
          />
        );
      }
    }

    return null;
  };

  return (
    <div className="min-h-screen bg-slate-50 pb-24 lg:pb-8">
      {/* Compact Sticky Top Bar */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={handleExitHome}
              className="flex h-9 shrink-0 items-center rounded-lg border border-slate-200 px-2.5 text-xs font-semibold text-slate-600 active:bg-slate-100"
            >
              ←
            </button>
            <div className="min-w-0">
              <p className="truncate text-xs font-bold text-slate-900 sm:text-sm">
                {activeCatalog.label}
              </p>
              <p className="text-[11px] text-slate-500">
                {answeredCount}/{totalItems} câu
              </p>
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
            {/* Swap Strict <-> Free Mode ngay trên Header */}
            <button
              type="button"
              onClick={handleSwapMode}
              className={`inline-flex h-9 items-center gap-1 rounded-lg border px-2.5 text-[11px] font-bold transition active:scale-95 sm:text-xs ${examState.mode === 'strict'
                  ? 'border-blue-200 bg-blue-50 text-blue-800'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-800'
                }`}
              title="Chạm để đổi qua lại giữa Strict và Free Mode"
            >
              {examState.mode === 'strict' ? (
                <>
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span>Strict</span>
                </>
              ) : (
                <>
                  <Unlock className="h-3.5 w-3.5" />
                  <span>Free</span>
                </>
              )}
            </button>

            <div
              className={`flex h-9 items-center gap-1 rounded-lg px-2 font-mono text-xs font-bold ${examState.mode === 'free'
                  ? 'bg-slate-100 text-slate-400'
                  : examState.remainingSeconds < 300
                    ? 'bg-rose-100 text-rose-700'
                    : 'bg-slate-100 text-slate-800'
                }`}
            >
              <Clock className="h-3.5 w-3.5" />
              <span>{formatTimer(examState.remainingSeconds)}</span>
            </div>

            <button
              type="button"
              onClick={handleSubmit}
              className="h-9 rounded-lg bg-blue-600 px-3 text-xs font-bold text-white active:scale-95 hover:bg-blue-700"
            >
              Nộp
            </button>
          </div>
        </div>
      </header>

      {/* Main Content + Desktop Sidebar */}
      <div className="mx-auto grid max-w-6xl gap-6 px-3.5 py-5 sm:px-6 lg:grid-cols-[260px_1fr]">
        <aside className="hidden lg:sticky lg:top-20 lg:block lg:self-start">
          <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="mb-3 text-xs font-bold uppercase tracking-wide text-slate-500">
              Danh sách phần thi
            </p>
            {renderNavigatorContent()}
          </div>
        </aside>

        <main className="min-w-0 space-y-5">
          {renderMainContent()}

          {/* Desktop Footer Controls */}
          <div className="hidden items-center justify-between border-t border-slate-200 pt-4 lg:flex">
            <button
              type="button"
              onClick={handleToggleFlag}
              className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold ${isFlagged
                  ? 'border-amber-400 bg-amber-50 text-amber-800'
                  : 'border-slate-200 bg-white text-slate-600'
                }`}
            >
              <Flag className="h-3.5 w-3.5" />
              {isFlagged ? 'Đã gắn cờ' : 'Gắn cờ xem lại'}
            </button>

            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentIdx <= 1}
                onClick={() => handleNavigate(currentIdx - 1)}
                className="inline-flex items-center gap-1 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" /> Trước
              </button>
              <button
                type="button"
                disabled={currentIdx >= maxIdx}
                onClick={() => handleNavigate(currentIdx + 1)}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
              >
                Tiếp <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </main>
      </div>

      {/* Mobile Sticky Bottom Navigation Bar */}
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 px-3 py-2 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-xl items-center justify-between gap-2">
          <button
            type="button"
            disabled={currentIdx <= 1}
            onClick={() => handleNavigate(currentIdx - 1)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 active:bg-slate-100 disabled:opacity-35"
            aria-label="Trước"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>

          <button
            type="button"
            onClick={() => setMobileNavOpen(true)}
            className="flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-slate-100 px-3 text-xs font-bold text-slate-800 active:bg-slate-200"
          >
            <LayoutGrid className="h-4 w-4 text-blue-600" />
            <span>
              {isListening
                ? `Câu ${currentIdx} / ${maxIdx}`
                : READING_STEPS[currentIdx - 1]?.short ?? `Phần ${currentIdx}/${maxIdx}`}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleFlag}
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${isFlagged
                ? 'border-amber-400 bg-amber-50 text-amber-600'
                : 'border-slate-200 bg-white text-slate-500'
              }`}
            aria-label="Gắn cờ xem lại"
          >
            <Flag className="h-4 w-4" />
          </button>

          <button
            type="button"
            disabled={currentIdx >= maxIdx}
            onClick={() => handleNavigate(currentIdx + 1)}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-slate-900 text-white active:bg-slate-800 disabled:opacity-35"
            aria-label="Tiếp"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </div>
      </nav>

      {/* Mobile Bottom Sheet Drawer */}
      {mobileNavOpen && (
        <div
          className="fixed inset-0 z-40 flex items-end bg-slate-900/40 backdrop-blur-[1px] lg:hidden"
          onClick={() => setMobileNavOpen(false)}
        >
          <div
            className="max-h-[75vh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <p className="text-sm font-bold text-slate-900">
                Chuyển nhanh ({answeredCount}/{totalItems} câu đã làm)
              </p>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            {renderNavigatorContent()}
          </div>
        </div>
      )}
    </div>
  );
}

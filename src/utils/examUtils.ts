import {
  AptisListeningTest,
  AptisReadingTest,
  AudioManifest,
  AudioRecordingEntry,
  GradedItem,
  GradingSummary,
  ListeningAnswers,
  OptionLetter,
  ReadingAnswers,
  SentenceLabel,
  TestCatalogItem,
} from '../types/aptis';

export { TEST_CATALOG } from 'virtual:aptis-catalog';

const pad2 = (n: number) => String(n).padStart(2, '0');

export function getPart1AudioKey(testPrefix: string, taskId: number): string {
  return `${testPrefix}_r${pad2(taskId)}_p1_q${pad2(taskId)}`;
}

export function getPart2AudioKey(testPrefix: string, speakerIndex: number): string {
  const letters = ['a', 'b', 'c', 'd'];
  const recordingNum = 14 + speakerIndex;
  const letter = letters[speakerIndex] ?? 'a';
  return `${testPrefix}_r${pad2(recordingNum)}_p2_q14${letter}`;
}

export function getPart3AudioKey(testPrefix: string): string {
  return `${testPrefix}_r18_p3_q15`;
}

export function getPart4AudioKey(testPrefix: string, taskId: number): string {
  const recordingNum = taskId === 16 ? 19 : 20;
  return `${testPrefix}_r${pad2(recordingNum)}_p4_q${taskId}`;
}

export function resolveRecording(
  manifest: AudioManifest | null,
  recordingKey: string
): AudioRecordingEntry | null {
  if (!manifest?.recordings) return null;
  return manifest.recordings[recordingKey] ?? null;
}

export function extractOptionLetter(optionText: string, index: number): OptionLetter {
  const match = optionText.trim().match(/^([ABC])\./i);
  if (match) return match[1].toUpperCase() as OptionLetter;
  return (['A', 'B', 'C'][index] ?? 'A') as OptionLetter;
}

export function estimateCefrByScore50(scaledScore: number, skill: 'listening' | 'reading'): string {
  if (skill === 'reading') {
    if (scaledScore >= 46) return 'C1';
    if (scaledScore >= 38) return 'B2';
    if (scaledScore >= 26) return 'B1';
    if (scaledScore >= 16) return 'A2';
    if (scaledScore >= 8) return 'A1';
    return 'A0';
  }
  if (scaledScore >= 44) return 'C1';
  if (scaledScore >= 36) return 'B2';
  if (scaledScore >= 26) return 'B1';
  if (scaledScore >= 16) return 'A2';
  return 'A1';
}

// ==================== LISTENING HELPERS ====================
export function countListeningAnswered(answers: ListeningAnswers): number {
  return (
    Object.keys(answers.part1).length +
    Object.keys(answers.part2).length +
    Object.keys(answers.part3).length +
    Object.keys(answers.part4).length
  );
}

export function isListeningTaskAnswered(
  taskId: number,
  answers: ListeningAnswers,
  test: AptisListeningTest
): boolean {
  if (taskId >= 1 && taskId <= 13) return Boolean(answers.part1[taskId]);
  if (taskId === 14) {
    return test.part_2.speakers.every((sp) => answers.part2[sp.speaker_label] !== undefined);
  }
  if (taskId === 15) {
    return test.part_3.statements.every((st) => answers.part3[st.statement_id] !== undefined);
  }
  const p4 = test.part_4.find((t) => t.task_id === taskId);
  return p4 ? p4.questions.every((q) => Boolean(answers.part4[q.sub_question_id])) : false;
}

export function gradeListeningTest(
  testPrefix: string,
  test: AptisListeningTest,
  answers: ListeningAnswers
): GradingSummary {
  const items: GradedItem[] = [];
  const byPart: Record<1 | 2 | 3 | 4, { correct: number; total: number }> = {
    1: { correct: 0, total: 0 },
    2: { correct: 0, total: 0 },
    3: { correct: 0, total: 0 },
    4: { correct: 0, total: 0 },
  };

  for (const task of test.part_1) {
    const userLetter = answers.part1[task.task_id] ?? null;
    const isCorrect = userLetter === task.correct_option;
    const findOpt = (letter: OptionLetter | null) =>
      letter ? task.options[['A', 'B', 'C'].indexOf(letter)] ?? letter : null;

    byPart[1].total += 1;
    if (isCorrect) byPart[1].correct += 1;

    items.push({
      id: `l_p1_${task.task_id}`,
      part: 1,
      label: `Part 1 — Q${task.task_id}`,
      questionText: task.question,
      userAnswer: findOpt(userLetter),
      correctAnswer: findOpt(task.correct_option) ?? task.correct_option,
      isCorrect,
      audioKey: getPart1AudioKey(testPrefix, task.task_id),
      transcript: task.transcript,
      evidenceQuote: task.answer_evidence_quote,
      explanation: task.distractor_trap_type ? `Loại bẫy: ${task.distractor_trap_type}` : undefined,
      distractorNotes: task.distractor_notes,
    });
  }

  const poolMap = new Map(test.part_2.options_pool.map((o) => [o.option_id, o.text]));
  test.part_2.speakers.forEach((sp, idx) => {
    const userOptId = answers.part2[sp.speaker_label];
    const isCorrect = userOptId === sp.correct_option_id;
    byPart[2].total += 1;
    if (isCorrect) byPart[2].correct += 1;

    items.push({
      id: `l_p2_${idx}`,
      part: 2,
      label: `Part 2 — Q14 (${sp.speaker_label})`,
      questionText: `${sp.speaker_label} — ${test.part_2.topic}`,
      userAnswer: userOptId ? `${userOptId}. ${poolMap.get(userOptId) ?? ''}` : null,
      correctAnswer: `${sp.correct_option_id}. ${poolMap.get(sp.correct_option_id) ?? ''}`,
      isCorrect,
      audioKey: getPart2AudioKey(testPrefix, idx),
      transcript: sp.transcript,
      evidenceQuote: sp.answer_evidence_quote,
      explanation: sp.paraphrase_explanation,
      distractorNotes: sp.distractor_notes,
    });
  });

  for (const st of test.part_3.statements) {
    const userChoice = answers.part3[st.statement_id] ?? null;
    const isCorrect = userChoice === st.correct_answer;
    byPart[3].total += 1;
    if (isCorrect) byPart[3].correct += 1;

    items.push({
      id: `l_p3_${st.statement_id}`,
      part: 3,
      label: `Part 3 — Q15.${st.statement_id}`,
      questionText: st.statement_text,
      userAnswer: userChoice,
      correctAnswer: st.correct_answer,
      isCorrect,
      audioKey: getPart3AudioKey(testPrefix),
      dialogueTurns: test.part_3.dialogue_turns,
      evidenceQuote: st.answer_evidence_quote,
      explanation: st.reasoning,
      distractorNotes: st.distractor_notes,
    });
  }

  for (const task of test.part_4) {
    for (const q of task.questions) {
      const userLetter = answers.part4[q.sub_question_id] ?? null;
      const isCorrect = userLetter === q.correct_option;
      const findOpt = (letter: OptionLetter | null) =>
        letter ? q.options[['A', 'B', 'C'].indexOf(letter)] ?? letter : null;

      byPart[4].total += 1;
      if (isCorrect) byPart[4].correct += 1;

      items.push({
        id: `l_p4_${q.sub_question_id}`,
        part: 4,
        label: `Part 4 — Q${q.sub_question_id} (${task.topic})`,
        questionText: q.question_text,
        userAnswer: findOpt(userLetter),
        correctAnswer: findOpt(q.correct_option) ?? q.correct_option,
        isCorrect,
        audioKey: getPart4AudioKey(testPrefix, task.task_id),
        transcript: task.transcript,
        evidenceQuote: q.answer_evidence_quote,
        explanation: q.inference_type ? `Dạng câu hỏi: ${q.inference_type}` : undefined,
        distractorNotes: q.distractor_notes,
      });
    }
  }

  const totalItems = items.length;
  const correctCount = items.filter((i) => i.isCorrect).length;
  const scaledScore = correctCount * 2;

  return {
    skill: 'listening',
    totalItems,
    correctCount,
    scaledScore,
    estimatedCefr: estimateCefrByScore50(scaledScore, 'listening'),
    byPart,
    items,
  };
}

// ==================== READING HELPERS ====================
export function createInitialReadingAnswers(test: AptisReadingTest): ReadingAnswers {
  const part2: Record<string, SentenceLabel[]> = {};
  const part2Touched: Record<string, boolean> = {};
  for (const task of test.part_2) {
    part2[task.task_code] = task.jumbled_sentences.map((s) => s.label);
    part2Touched[task.task_code] = false;
  }
  return {
    part1: {},
    part2,
    part2Touched,
    part3: {},
    part4: {},
  };
}

export function countReadingAnswered(answers: ReadingAnswers, test: AptisReadingTest): number {
  const p1 = Object.keys(answers.part1).length;
  const p2 = test.part_2.reduce(
    (sum, t) => sum + (answers.part2Touched[t.task_code] ? t.correct_order.length : 0),
    0
  );
  const p3 = Object.keys(answers.part3).length;
  const p4 = Object.keys(answers.part4).length;
  return p1 + p2 + p3 + p4;
}

export function isReadingStepComplete(
  step: number,
  answers: ReadingAnswers,
  test: AptisReadingTest
): boolean {
  if (step === 1) return test.part_1.gaps.every((g) => Boolean(answers.part1[g.gap_number]));
  if (step === 2) return Boolean(answers.part2Touched[test.part_2[0]?.task_code ?? '2A']);
  if (step === 3) return Boolean(answers.part2Touched[test.part_2[1]?.task_code ?? '2B']);
  if (step === 4) {
    return test.part_3.statements.every((s) => Boolean(answers.part3[s.statement_number]));
  }
  if (step === 5) {
    return test.part_4.paragraphs.every((p) => Boolean(answers.part4[p.paragraph_number]));
  }
  return false;
}

export function gradeReadingTest(test: AptisReadingTest, answers: ReadingAnswers): GradingSummary {
  const items: GradedItem[] = [];
  const byPart: Record<1 | 2 | 3 | 4, { correct: number; total: number }> = {
    1: { correct: 0, total: 0 },
    2: { correct: 0, total: 0 },
    3: { correct: 0, total: 0 },
    4: { correct: 0, total: 0 },
  };

  // Part 1 (5 gaps)
  for (const gap of test.part_1.gaps) {
    const userLetter = answers.part1[gap.gap_number] ?? null;
    const isCorrect = userLetter === gap.correct_option;
    byPart[1].total += 1;
    if (isCorrect) byPart[1].correct += 1;

    items.push({
      id: `r_p1_${gap.gap_number}`,
      part: 1,
      label: `Part 1 — Gap (${gap.gap_number})`,
      questionText: `Chỗ trống (${gap.gap_number}) — ${gap.test_focus ?? test.part_1.topic}`,
      userAnswer: userLetter ? `${userLetter}. ${gap.options[userLetter]}` : null,
      correctAnswer: `${gap.correct_option}. ${gap.options[gap.correct_option]}`,
      isCorrect,
      evidenceQuote: gap.answer_evidence,
      explanation: gap.pos_tag ? `Từ loại: ${gap.pos_tag}` : undefined,
      distractorNotes: gap.distractor_notes,
    });
  }

  // Part 2 (2A & 2B: 5 positions each = 10 items)
  for (const task of test.part_2) {
    const userOrder = answers.part2[task.task_code] ?? [];
    const touched = Boolean(answers.part2Touched[task.task_code]);
    const sentMap = new Map(task.jumbled_sentences.map((s) => [s.label, s.text]));

    task.correct_order.forEach((correctLabel, idx) => {
      const userLabel = touched ? userOrder[idx] ?? null : null;
      const isCorrect = userLabel === correctLabel;
      const proof = task.cohesion_chain_proof[idx];
      byPart[2].total += 1;
      if (isCorrect) byPart[2].correct += 1;

      items.push({
        id: `r_p2_${task.task_code}_${idx + 1}`,
        part: 2,
        label: `Part ${task.task_code} — Vị trí #${idx + 1} (${task.topic})`,
        questionText: `Câu đứng ở vị trí số ${idx + 1} sau câu cố định (0)`,
        userAnswer: userLabel ? `${userLabel}. ${sentMap.get(userLabel) ?? ''}` : null,
        correctAnswer: `${correctLabel}. ${sentMap.get(correctLabel) ?? ''}`,
        isCorrect,
        evidenceQuote: proof ? `${proof.transition} (${proof.cohesion_device})` : correctLabel,
        explanation: proof?.explanation,
        distractorNotes: `Thứ tự đúng toàn bài: 0 → ${task.correct_order.join(' → ')}`,
      });
    });
  }

  // Part 3 (7 statements)
  for (const st of test.part_3.statements) {
    const userPerson = answers.part3[st.statement_number] ?? null;
    const isCorrect = userPerson === st.correct_person;
    byPart[3].total += 1;
    if (isCorrect) byPart[3].correct += 1;

    items.push({
      id: `r_p3_${st.statement_number}`,
      part: 3,
      label: `Part 3 — Câu ${st.statement_number}`,
      questionText: st.statement_text,
      userAnswer: userPerson ? `Person ${userPerson}` : null,
      correctAnswer: `Person ${st.correct_person}`,
      isCorrect,
      evidenceQuote: st.answer_evidence_quote,
      explanation: st.paraphrase_mapping,
      distractorNotes: st.distractor_trap_notes,
    });
  }

  // Part 4 (7 paragraphs)
  const headingMap = new Map(test.part_4.headings_pool.map((h) => [h.heading_id, h.text]));
  for (const p of test.part_4.paragraphs) {
    const userHeadingId = answers.part4[p.paragraph_number];
    const isCorrect = userHeadingId === p.correct_heading_id;
    byPart[4].total += 1;
    if (isCorrect) byPart[4].correct += 1;

    items.push({
      id: `r_p4_${p.paragraph_number}`,
      part: 4,
      label: `Part 4 — Đoạn ${p.paragraph_number}`,
      questionText: p.main_idea_summary ?? `Đoạn văn số ${p.paragraph_number}`,
      userAnswer: userHeadingId
        ? `${userHeadingId}. ${headingMap.get(userHeadingId) ?? ''}`
        : null,
      correctAnswer: `${p.correct_heading_id}. ${headingMap.get(p.correct_heading_id) ?? ''}`,
      isCorrect,
      transcript: p.text,
      evidenceQuote: p.answer_evidence_quote,
      explanation: p.distractor_trap_type ? `Loại bẫy: ${p.distractor_trap_type}` : undefined,
      distractorNotes: p.distractor_notes,
    });
  }

  const totalItems = items.length;
  const correctCount = items.filter((i) => i.isCorrect).length;
  const scaledScore = Math.round((correctCount / Math.max(1, totalItems)) * 50);

  return {
    skill: 'reading',
    totalItems,
    correctCount,
    scaledScore,
    estimatedCefr: estimateCefrByScore50(scaledScore, 'reading'),
    byPart,
    items,
  };
}

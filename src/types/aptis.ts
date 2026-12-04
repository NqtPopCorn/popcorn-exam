export type SkillType = 'listening' | 'reading';
export type ExamMode = 'strict' | 'free';

export type OptionLetter = 'A' | 'B' | 'C';
export type PersonLetter = 'A' | 'B' | 'C' | 'D';
export type SentenceLabel = 'A' | 'B' | 'C' | 'D' | 'E';
export type Part3Choice = 'Man' | 'Woman' | 'Both';

// ==================== LISTENING TYPES ====================
export interface SpeakerInfo {
  role?: string;
  name?: string;
  gender: string;
  accent: string;
  voice_profile_code: string;
}

export interface ListeningMetadata {
  test_id: string;
  title?: string;
  exam_variant: string;
  skill: string;
  year: number;
  total_tasks: number;
  total_recordings: number;
  time_limit_minutes: number;
  max_replays: number;
  topics_summary?: Record<string, string>;
}

export interface ListeningPart1Task {
  task_id: number;
  cefr_level: string;
  context_prompt: string;
  speakers: SpeakerInfo[];
  transcript: string;
  question: string;
  options: string[];
  correct_option: OptionLetter;
  answer_evidence_quote: string;
  distractor_trap_type?: string;
  distractor_notes: string;
}

export interface ListeningPart2Option {
  option_id: number;
  text: string;
}

export interface ListeningPart2Speaker {
  speaker_label: string;
  gender: string;
  accent: string;
  voice_profile_code: string;
  transcript: string;
  correct_option_id: number;
  answer_evidence_quote: string;
  paraphrase_explanation?: string;
  distractor_notes: string;
}

export interface ListeningPart2Data {
  task_id: number;
  cefr_level: string;
  topic: string;
  instruction: string;
  options_pool: ListeningPart2Option[];
  unused_distractor_notes?: string;
  speakers: ListeningPart2Speaker[];
}

export interface DialogueTurn {
  speaker: string;
  text: string;
}

export interface ListeningPart3Statement {
  statement_id: number;
  statement_text: string;
  correct_answer: Part3Choice;
  answer_evidence_quote: string;
  reasoning?: string;
  distractor_notes: string;
}

export interface ListeningPart3Data {
  task_id: number;
  cefr_level: string;
  topic: string;
  instruction: string;
  participants: {
    man: SpeakerInfo;
    woman: SpeakerInfo;
  };
  dialogue_turns: DialogueTurn[];
  statements: ListeningPart3Statement[];
}

export interface ListeningPart4SubQuestion {
  sub_question_id: string;
  question_text: string;
  options: string[];
  correct_option: OptionLetter;
  inference_type?: string;
  answer_evidence_quote: string;
  distractor_notes: string;
}

export interface ListeningPart4Task {
  task_id: number;
  cefr_level: string;
  topic: string;
  speaker_role: string;
  gender: string;
  accent: string;
  voice_profile_code: string;
  transcript: string;
  questions: ListeningPart4SubQuestion[];
}

export interface AptisListeningTest {
  metadata: ListeningMetadata;
  part_1: ListeningPart1Task[];
  part_2: ListeningPart2Data;
  part_3: ListeningPart3Data;
  part_4: ListeningPart4Task[];
}

export interface AudioRecordingEntry {
  url: string;
  duration: number | null;
  bytes: number;
  format: string;
}

export interface AudioManifest {
  test_id: string;
  cloudinary_folder: string;
  total_uploaded: number;
  generated_at: string;
  recordings: Record<string, AudioRecordingEntry>;
}

// ==================== READING TYPES ====================
export interface ReadingMetadata {
  test_number: number;
  exam_variant: string;
  skill: string;
  year: number;
  total_parts: number;
  total_scored_items: number;
  time_limit_minutes: number;
  target_cefr_span: string;
}

export interface ReadingPart1Gap {
  gap_number: number;
  pos_tag?: string;
  test_focus?: string;
  options: Record<OptionLetter, string>;
  correct_option: OptionLetter;
  answer_evidence: string;
  distractor_notes: string;
}

export interface ReadingPart1Data {
  cefr_level: string;
  genre: string;
  topic: string;
  instruction: string;
  text_with_gaps: string;
  example_gap_0: {
    options: Record<OptionLetter, string>;
    correct_option: OptionLetter;
    correct_word: string;
  };
  gaps: ReadingPart1Gap[];
}

export interface ReadingPart2Sentence {
  label: SentenceLabel;
  text: string;
}

export interface CohesionProof {
  transition: string;
  cohesion_device: string;
  explanation: string;
}

export interface ReadingPart2Task {
  task_code: '2A' | '2B' | string;
  cefr_level: string;
  text_type: string;
  topic: string;
  instruction: string;
  fixed_first_sentence: string;
  jumbled_sentences: ReadingPart2Sentence[];
  correct_order: SentenceLabel[];
  cohesion_chain_proof: CohesionProof[];
}

export interface ReadingPart3Person {
  person_id: PersonLetter;
  stance_summary?: string;
  text: string;
}

export interface ReadingPart3Statement {
  statement_number: number;
  statement_text: string;
  correct_person: PersonLetter;
  answer_evidence_quote: string;
  paraphrase_mapping?: string;
  distractor_trap_notes: string;
}

export interface ReadingPart3Data {
  cefr_level: string;
  topic: string;
  instruction: string;
  persons: ReadingPart3Person[];
  statements: ReadingPart3Statement[];
}

export interface ReadingPart4Paragraph {
  paragraph_number: number;
  text: string;
  correct_heading_id: number;
  main_idea_summary?: string;
  answer_evidence_quote: string;
  distractor_trap_type?: string;
  distractor_notes: string;
}

export interface ReadingPart4Heading {
  heading_id: number;
  text: string;
}

export interface ReadingPart4Data {
  cefr_level: string;
  topic: string;
  article_title: string;
  instruction: string;
  intro_paragraph_0: string;
  paragraphs: ReadingPart4Paragraph[];
  headings_pool: ReadingPart4Heading[];
  unused_distractor_heading_id: number;
  unused_distractor_rationale?: string;
}

export interface AptisReadingTest {
  metadata: ReadingMetadata;
  part_1: ReadingPart1Data;
  part_2: ReadingPart2Task[];
  part_3: ReadingPart3Data;
  part_4: ReadingPart4Data;
}

// ==================== SHARED / STATE TYPES ====================
export interface TestCatalogItem {
  id: string;
  skill: SkillType;
  prefix: string; // e.g., "test01" for listening audio key
  label: string;
  testJsonPath: string;
  manifestPath?: string;
}

export interface ListeningAnswers {
  part1: Record<number, OptionLetter>;
  part2: Record<string, number>;
  part3: Record<number, Part3Choice>;
  part4: Record<string, OptionLetter>;
}

export interface ReadingAnswers {
  part1: Record<number, OptionLetter>; // gap_number (1..5) -> A|B|C
  part2: Record<string, SentenceLabel[]>; // "2A" | "2B" -> ordered 5 labels
  part2Touched: Record<string, boolean>; // đã tương tác sắp xếp chưa
  part3: Record<number, PersonLetter>; // statement_number (1..7) -> A|B|C|D
  part4: Record<number, number>; // paragraph_number (1..7) -> heading_id (1..8)
}

export interface SavedListeningState {
  skill: 'listening';
  testId: string;
  mode: ExamMode;
  answers: ListeningAnswers;
  playCounts: Record<string, number>;
  flaggedTasks: number[];
  remainingSeconds: number;
  currentTaskId: number; // 1..17
  submitted: boolean;
  submittedAt?: string;
}

export interface SavedReadingState {
  skill: 'reading';
  testId: string;
  mode: ExamMode;
  answers: ReadingAnswers;
  flaggedSteps: number[]; // 1..5 (1: Part 1, 2: Part 2A, 3: Part 2B, 4: Part 3, 5: Part 4)
  remainingSeconds: number;
  currentStep: number; // 1..5
  submitted: boolean;
  submittedAt?: string;
}

export interface GradedItem {
  id: string;
  part: 1 | 2 | 3 | 4;
  label: string;
  questionText: string;
  userAnswer: string | null;
  correctAnswer: string;
  isCorrect: boolean;
  audioKey?: string;
  transcript?: string;
  dialogueTurns?: DialogueTurn[];
  evidenceQuote: string;
  explanation?: string;
  distractorNotes: string;
}

export interface GradingSummary {
  skill: SkillType;
  totalItems: number;
  correctCount: number;
  scaledScore: number;
  estimatedCefr: string;
  byPart: Record<1 | 2 | 3 | 4, { correct: number; total: number }>;
  items: GradedItem[];
}

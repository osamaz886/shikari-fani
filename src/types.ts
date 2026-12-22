export type TabId = 'solver' | 'tricks' | 'quiz' | 'saved' | 'settings';

export type Dialect = 'sorani' | 'badini';

export type SolveMode = 'fani' | 'wazari' | 'detailed';

export type SubjectId =
  | 'general'
  | 'math'
  | 'physics'
  | 'chemistry'
  | 'biology'
  | 'kurdish'
  | 'arabic'
  | 'english'
  | 'religion';

export type ChapterId =
  | 'limits'
  | 'derivatives'
  | 'applications'
  | 'integrals'
  | 'logs'
  | 'differential';

export interface ChapterInfo {
  id: ChapterId;
  number: string;
  shortTitle: string;
  title: string;
  english: string;
}

export interface ChatImageAttachment {
  mimeType: string;
  previewUrl: string;
}

export interface ChatDocumentAttachment {
  name: string;
  size: number;
  mimeType: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  mode?: SolveMode;
  subject?: SubjectId;
  dialect?: Dialect;
  image?: ChatImageAttachment;
  document?: ChatDocumentAttachment;
  createdAt: number;
  error?: boolean;
  streaming?: boolean;
  /** Finished answers per `mode|dialect`, so switching back is instant */
  variants?: Record<string, string>;
}

export interface ChatSession {
  id: string;
  title: string;
  mode: SolveMode;
  subject?: SubjectId;
  dialect?: Dialect;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface MathTrick {
  id: string;
  chapter: ChapterId;
  title: string;
  englishTag: string;
  formula: string;
  whenToUse: string;
  examplePrompt: string;
  exampleSteps: string[];
  exampleAnswer: string;
  practiceQuery: string;
}

export interface QuizQuestion {
  id: string;
  chapter?: ChapterId;
  subject?: SubjectId;
  prompt: string;
  options: string[];
  correctIndex: number;
  trickName: string;
  explanation: string;
  source?: 'offline' | 'ai';
}

export interface QuizStats {
  answered: number;
  correct: number;
  streak: number;
  bestStreak: number;
}

export interface SavedSolution {
  id: string;
  question: string;
  answer: string;
  trickName?: string;
  mode: SolveMode;
  subject?: SubjectId;
  dialect?: Dialect;
  savedAt: number;
}

export type ThemePreference = 'light' | 'dark' | 'system';

export interface AppSettings {
  theme: ThemePreference;
  fontSize: 'normal' | 'large';
  defaultMode: SolveMode;
  defaultSubject: SubjectId;
  dialect: Dialect;
  showTimer: boolean;
}

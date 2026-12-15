export type UserId = 'paulo' | 'isabela' | 'duda';

export type MasteryStatus = 'desconhecido' | 'aprendido' | 'consolidado' | 'dominado';

export type QuestionType = 'multiple_choice' | 'fill_blank' | 'open_ended';

export interface UserQuestionProgress {
  status: MasteryStatus;
  correctCount: number;
}

export interface Question {
  id: string;
  topicId: string;
  type: QuestionType;
  prompt: string;
  options?: string[];
  correctAnswer: string;
  explanation: string;
  status: MasteryStatus;
  correctCount: number;
  lastReviewedAt?: Partial<Record<UserId, number>>;
  userProgress?: Partial<Record<UserId, UserQuestionProgress>>;
}

export interface Topic {
  id: string;
  title: string;
  conceptCount: number;
}

export interface Track {
  id: string;
  title: string;
  summary?: string;
  createdAt: number;
  createdBy: string;
  isKidsTrack?: boolean;
  topics: Topic[];
  questions: Question[];
}

export interface UserStats {
  name: string;
  xp: number;
  stars?: number;
  streak: number;
  lastStudyDate: string | null;
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  lightMode?: boolean;
}

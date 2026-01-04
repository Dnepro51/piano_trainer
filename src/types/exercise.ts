export interface ExerciseResult {
  correct: number;
  wrong: number;
  total: number;
  accuracy: number; // 0-100%
  averageResponseTime: number; // ms
  responses: NoteResponse[];
}

export interface NoteResponse {
  expectedNote: number;
  playedNote: number;
  isCorrect: boolean;
  responseTime: number; // ms
  timestamp: number;
}

export interface ExerciseSettings {
  // Диапазон нот
  minNote: number; // MIDI
  maxNote: number; // MIDI

  // Какие ноты включать
  includeBlackKeys: boolean;

  // Количество нот в упражнении
  totalNotes: number;

  // Подсказки
  showNoteNames: boolean;      // Показывать название ноты на стане
  showHints: boolean;          // Показывать подсказку при ошибке

  // Время
  feedbackDuration: number;    // Длительность показа фидбека (мс)

  // Ключи
  clef: 'treble' | 'bass' | 'both';
}

export const DEFAULT_EXERCISE_SETTINGS: ExerciseSettings = {
  minNote: 48, // C3
  maxNote: 72, // C5
  includeBlackKeys: true,
  totalNotes: 10,
  showNoteNames: false,
  showHints: true,
  feedbackDuration: 800,
  clef: 'both',
};

// Нота из MIDI файла
export interface MidiFileNote {
  midi: number;           // MIDI номер (60 = C4)
  time: number;           // Время начала в секундах
  duration: number;       // Длительность в секундах
  velocity: number;       // Velocity (0-1)
  ticks: number;          // Позиция в MIDI тиках
  durationTicks: number;  // Длительность в тиках
  name: string;           // Название ("C4", "D#5")
}

// Трек из MIDI файла
export interface MidiTrack {
  name: string;
  channel: number;
  notes: MidiFileNote[];
  instrument?: string;
}

// Распарсенный MIDI файл
export interface ParsedMidiFile {
  name: string;
  duration: number;           // Длительность в секундах
  durationTicks: number;      // Длительность в тиках
  ppq: number;                // Pulses per quarter note
  bpm: number;                // Оригинальный темп
  timeSignature: [number, number]; // Например [4, 4]
  tracks: MidiTrack[];
  allNotes: MidiFileNote[];   // Все ноты из всех треков, отсортированные
}

// Событие - ноты в определённый момент времени
export interface NoteEvent {
  time: number;           // Время в секундах
  ticks: number;          // Время в тиках
  notes: MidiFileNote[];  // Ноты, начинающиеся в этот момент
  measure: number;        // Номер такта (1-based)
  beat: number;           // Номер доли в такте (1-based)
}

// Настройки плеера
export interface MidiPlayerSettings {
  bpm: number;                    // Текущий BPM
  useOriginalTempo: boolean;      // Использовать оригинальный темп
  waitMode: boolean;              // Wait Mode - ждать правильные ноты
  waitTimeout: number | null;     // Таймаут auto-advance (мс) или null
  metronomeEnabled: boolean;      // Метроном вкл/выкл
  metronomeVolume: number;        // Громкость метронома (0-1)
  showHints: boolean;             // Показывать названия нот
  countInMeasures: number;        // Тактов отсчёта перед стартом (0-2)
  playbackVolume: number;         // Громкость воспроизведения нот
  autoPlayNotes: boolean;         // Автоматически воспроизводить ноты
}

// Состояния плеера
export type MidiPlayerState =
  | 'idle'           // Файл не загружен
  | 'loading'        // Загрузка/парсинг
  | 'ready'          // Готов к воспроизведению
  | 'count-in'       // Отсчёт метронома
  | 'playing'        // Воспроизведение
  | 'waiting'        // Wait mode - ждём ввод
  | 'paused'         // Пауза
  | 'complete';      // Конец файла

// Текущая позиция воспроизведения
export interface PlaybackPosition {
  time: number;             // Время в секундах
  ticks: number;            // Время в тиках
  measure: number;          // Текущий такт
  beat: number;             // Текущая доля
  noteEventIndex: number;   // Индекс текущего/следующего события
}

// Статистика прохождения
export interface PlaybackStats {
  correctNotes: number;
  wrongNotes: number;
  missedNotes: number;
  totalNotes: number;
  accuracy: number;
}

// Настройки по умолчанию
export const DEFAULT_MIDI_PLAYER_SETTINGS: MidiPlayerSettings = {
  bpm: 120,
  useOriginalTempo: true,
  waitMode: true,
  waitTimeout: null,
  metronomeEnabled: true,
  metronomeVolume: 0.5,
  showHints: true,
  countInMeasures: 1,
  playbackVolume: 0.7,
  autoPlayNotes: false,
};

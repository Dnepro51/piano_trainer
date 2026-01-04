// Преобразование MIDI-номера в название ноты для VexFlow
// VexFlow использует формат: "c/4", "d#/5", "bb/3"

const NOTE_NAMES = ['c', 'c#', 'd', 'd#', 'e', 'f', 'f#', 'g', 'g#', 'a', 'a#', 'b'];

export function midiToVexFlowNote(midiNote: number): string {
  const octave = Math.floor(midiNote / 12) - 1;
  const noteIndex = midiNote % 12;
  const noteName = NOTE_NAMES[noteIndex];
  return `${noteName}/${octave}`;
}

// Преобразование названия ноты VexFlow в MIDI-номер
export function vexFlowNoteToMidi(vexNote: string): number {
  const [noteName, octaveStr] = vexNote.split('/');
  const octave = parseInt(octaveStr, 10);
  const noteIndex = NOTE_NAMES.indexOf(noteName.toLowerCase());
  if (noteIndex === -1) return -1;
  return (octave + 1) * 12 + noteIndex;
}

// Человекочитаемое название ноты
export function midiToNoteName(midiNote: number): string {
  const octave = Math.floor(midiNote / 12) - 1;
  const noteIndex = midiNote % 12;
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  return `${noteNames[noteIndex]}${octave}`;
}

// Определяет, нужен ли басовый или скрипичный ключ для ноты
export function getClefForNote(midiNote: number): 'treble' | 'bass' {
  // Middle C (C4) = 60
  // Ноты ниже C4 обычно в басовом ключе
  return midiNote >= 60 ? 'treble' : 'bass';
}

// Генерация случайной ноты в заданном диапазоне
export function generateRandomNote(minNote: number = 48, maxNote: number = 72): number {
  return Math.floor(Math.random() * (maxNote - minNote + 1)) + minNote;
}

// Проверка, является ли нота чёрной клавишей
export function isBlackKey(midiNote: number): boolean {
  const noteIndex = midiNote % 12;
  return [1, 3, 6, 8, 10].includes(noteIndex);
}

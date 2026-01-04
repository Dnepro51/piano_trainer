import { useEffect, useRef } from 'react';
import { Renderer, Stave, StaveNote, Voice, Formatter, Accidental } from 'vexflow';
import { midiToVexFlowNote, getClefForNote } from '../utils/noteHelpers';
import './SheetMusic.css';

interface SheetMusicProps {
  // Ноты для отображения (MIDI-номера)
  notes: number[];
  // Подсветка нот (правильно/неправильно)
  highlightedNotes?: Map<number, 'correct' | 'wrong' | 'active'>;
  // Ширина компонента
  width?: number;
}

export function SheetMusic({ notes, highlightedNotes, width = 400 }: SheetMusicProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<Renderer | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Очищаем предыдущий рендер
    containerRef.current.innerHTML = '';

    // Создаём renderer
    const renderer = new Renderer(containerRef.current, Renderer.Backends.SVG);
    rendererRef.current = renderer;

    // Размеры
    const height = 200;
    renderer.resize(width, height);

    const context = renderer.getContext();
    context.setFont('Arial', 10);

    // Если нет нот — показываем пустой стан
    if (notes.length === 0) {
      // Скрипичный ключ
      const trebleStave = new Stave(10, 20, width - 20);
      trebleStave.addClef('treble');
      trebleStave.setContext(context).draw();

      // Басовый ключ
      const bassStave = new Stave(10, 100, width - 20);
      bassStave.addClef('bass');
      bassStave.setContext(context).draw();
      return;
    }

    // Разделяем ноты на скрипичный и басовый ключ
    const trebleNotes = notes.filter(n => getClefForNote(n) === 'treble');
    const bassNotes = notes.filter(n => getClefForNote(n) === 'bass');

    // Скрипичный ключ
    const trebleStave = new Stave(10, 20, width - 20);
    trebleStave.addClef('treble');
    trebleStave.setContext(context).draw();

    // Басовый ключ
    const bassStave = new Stave(10, 100, width - 20);
    bassStave.addClef('bass');
    bassStave.setContext(context).draw();

    // Рисуем ноты в скрипичном ключе
    if (trebleNotes.length > 0) {
      drawNotes(context, trebleStave, trebleNotes, 'treble', highlightedNotes);
    }

    // Рисуем ноты в басовом ключе
    if (bassNotes.length > 0) {
      drawNotes(context, bassStave, bassNotes, 'bass', highlightedNotes);
    }
  }, [notes, highlightedNotes, width]);

  return <div ref={containerRef} className="sheet-music" />;
}

function drawNotes(
  context: any,
  stave: Stave,
  midiNotes: number[],
  clef: 'treble' | 'bass',
  highlightedNotes?: Map<number, 'correct' | 'wrong' | 'active'>
) {
  // Конвертируем MIDI в VexFlow формат
  const vexNotes = midiNotes.map(n => midiToVexFlowNote(n));

  // Создаём аккорд (все ноты одновременно)
  const staveNote = new StaveNote({
    clef: clef,
    keys: vexNotes,
    duration: 'w', // whole note
  });

  // Добавляем знаки альтерации
  vexNotes.forEach((note, index) => {
    if (note.includes('#')) {
      staveNote.addModifier(new Accidental('#'), index);
    } else if (note.includes('b')) {
      staveNote.addModifier(new Accidental('b'), index);
    }
  });

  // Подсветка нот
  if (highlightedNotes) {
    midiNotes.forEach((midiNote, index) => {
      const highlight = highlightedNotes.get(midiNote);
      if (highlight) {
        const color = highlight === 'correct' ? '#4CAF50' :
                      highlight === 'wrong' ? '#f44336' :
                      '#2196F3'; // active
        staveNote.setKeyStyle(index, { fillStyle: color, strokeStyle: color });
      }
    });
  }

  // Создаём голос и форматируем
  const voice = new Voice({ numBeats: 4, beatValue: 4 });
  voice.addTickable(staveNote);

  new Formatter().joinVoices([voice]).format([voice], width - 100);

  voice.draw(context, stave);
}

// Ширина стана (используется для форматирования)
const width = 400;

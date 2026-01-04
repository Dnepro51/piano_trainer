import { useRef, useEffect, useMemo } from 'react';
import { Renderer, Stave, StaveNote, Voice, Formatter, Accidental, StaveConnector } from 'vexflow';
import type { NoteEvent, PlaybackPosition } from '../../types/midiPlayer';
import { midiToVexFlowNote, getClefForNote } from '../../utils/noteHelpers';

interface MidiSheetMusicProps {
  noteEvents: NoteEvent[];
  position: PlaybackPosition;
  expectedNotes: number[];
  playedNotes: Map<number, 'correct' | 'wrong'>;
  activeNotes: number[];
  showHints: boolean;
  timeSignature?: [number, number];
  width?: number;
  visibleMeasures?: number;
}

export function MidiSheetMusic({
  noteEvents,
  position,
  expectedNotes,
  playedNotes,
  activeNotes,
  showHints,
  timeSignature = [4, 4],
  width = 800,
  visibleMeasures = 4,
}: MidiSheetMusicProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  // Группируем события по тактам
  const measureEvents = useMemo(() => {
    const currentMeasure = position.measure;
    const measures: Map<number, NoteEvent[]> = new Map();

    noteEvents.forEach(event => {
      if (event.measure >= currentMeasure && event.measure < currentMeasure + visibleMeasures) {
        if (!measures.has(event.measure)) {
          measures.set(event.measure, []);
        }
        measures.get(event.measure)!.push(event);
      }
    });

    return measures;
  }, [noteEvents, position.measure, visibleMeasures]);

  const currentEventIndex = position.noteEventIndex;

  useEffect(() => {
    if (!containerRef.current) return;
    containerRef.current.innerHTML = '';

    const renderer = new Renderer(containerRef.current, Renderer.Backends.SVG);
    const totalHeight = 240;
    renderer.resize(width, totalHeight);
    const context = renderer.getContext();

    const measureWidth = (width - 80) / visibleMeasures;
    const startX = 10;
    const trebleY = 20;
    const bassY = 130;

    // Получаем список тактов для отображения
    const currentMeasure = position.measure;
    const measuresToShow: number[] = [];
    for (let i = 0; i < visibleMeasures; i++) {
      measuresToShow.push(currentMeasure + i);
    }

    // Рисуем такты
    measuresToShow.forEach((measureNum, idx) => {
      const x = startX + idx * measureWidth;
      const isFirst = idx === 0;
      const staveWidth = isFirst ? measureWidth + 50 : measureWidth;
      const staveX = isFirst ? x : x + 50;

      // Treble stave
      const trebleStave = new Stave(staveX, trebleY, staveWidth);
      if (isFirst) {
        trebleStave.addClef('treble');
        trebleStave.addTimeSignature(`${timeSignature[0]}/${timeSignature[1]}`);
      }
      trebleStave.setContext(context).draw();

      // Bass stave
      const bassStave = new Stave(staveX, bassY, staveWidth);
      if (isFirst) {
        bassStave.addClef('bass');
      }
      bassStave.setContext(context).draw();

      // Соединяем станы в начале
      if (isFirst) {
        const connector = new StaveConnector(trebleStave, bassStave);
        connector.setType('single');
        connector.setContext(context).draw();
      }

      // Получаем события для этого такта
      const events = measureEvents.get(measureNum) || [];

      if (events.length > 0) {
        // Разделяем на treble и bass
        const trebleNotesData: { notes: number[], eventIdx: number }[] = [];
        const bassNotesData: { notes: number[], eventIdx: number }[] = [];

        events.forEach(event => {
          const globalIdx = noteEvents.indexOf(event);
          const trebleNotes = event.notes.filter(n => getClefForNote(n.midi) === 'treble').map(n => n.midi);
          const bassNotes = event.notes.filter(n => getClefForNote(n.midi) === 'bass').map(n => n.midi);

          if (trebleNotes.length > 0) {
            trebleNotesData.push({ notes: trebleNotes, eventIdx: globalIdx });
          }
          if (bassNotes.length > 0) {
            bassNotesData.push({ notes: bassNotes, eventIdx: globalIdx });
          }
        });

        // Рендерим ноты
        const renderNotes = (stave: Stave, notesData: { notes: number[], eventIdx: number }[], clef: 'treble' | 'bass') => {
          if (notesData.length === 0) return;

          const staveNotes = notesData.map(({ notes, eventIdx }) => {
            const vexNotes = notes.map(n => midiToVexFlowNote(n));

            const staveNote = new StaveNote({
              clef,
              keys: vexNotes,
              duration: 'q',
            });

            // Добавляем знаки альтерации
            vexNotes.forEach((note, index) => {
              if (note.includes('#')) {
                staveNote.addModifier(new Accidental('#'), index);
              } else if (note.includes('b')) {
                staveNote.addModifier(new Accidental('b'), index);
              }
            });

            // Раскрашиваем ноты
            notes.forEach((midi, index) => {
              let color = '#333';

              if (eventIdx < currentEventIndex) {
                // Прошедшие ноты
                const status = playedNotes.get(midi);
                if (status === 'correct') {
                  color = '#4CAF50';
                } else if (status === 'wrong') {
                  color = '#f44336';
                } else {
                  color = '#999';
                }
              } else if (expectedNotes.includes(midi)) {
                // Текущие ожидаемые ноты
                if (activeNotes.includes(midi)) {
                  color = '#4CAF50'; // Нажата правильно
                } else {
                  color = '#2196F3'; // Ожидает нажатия
                }
              }

              staveNote.setKeyStyle(index, { fillStyle: color, strokeStyle: color });
            });

            return staveNote;
          });

          try {
            const voice = new Voice({ numBeats: timeSignature[0], beatValue: timeSignature[1] }).setStrict(false);
            voice.addTickables(staveNotes);
            new Formatter().joinVoices([voice]).format([voice], staveWidth - 30);
            voice.draw(context, stave);
          } catch (e) {
            console.warn('VexFlow render error:', e);
          }
        };

        renderNotes(trebleStave, trebleNotesData, 'treble');
        renderNotes(bassStave, bassNotesData, 'bass');
      }
    });

  }, [measureEvents, expectedNotes, playedNotes, activeNotes, currentEventIndex, width, visibleMeasures, timeSignature, noteEvents, position.measure]);

  // Показываем неправильно нажатые ноты в подсказках (не на отдельном стане)
  const wrongNotes = activeNotes.filter(n => !expectedNotes.includes(n) && expectedNotes.length > 0);

  return (
    <div className="midi-sheet-music">
      <div ref={containerRef} className="sheet-container" />

      {showHints && expectedNotes.length > 0 && (
        <div className="note-hints">
          <span>Играйте: </span>
          {expectedNotes.map((midi, i) => {
            const isPressed = activeNotes.includes(midi);
            return (
              <span
                key={i}
                className={`hint-note ${isPressed ? 'pressed' : ''}`}
                style={{ color: isPressed ? '#4CAF50' : '#1976D2' }}
              >
                {midiToNoteName(midi)}
                {i < expectedNotes.length - 1 ? ', ' : ''}
              </span>
            );
          })}
        </div>
      )}

      {wrongNotes.length > 0 && (
        <div className="wrong-notes-hint" style={{
          marginTop: '8px',
          padding: '8px 12px',
          background: '#ffebee',
          borderRadius: '4px',
          color: '#c62828',
          fontSize: '14px'
        }}>
          Неправильно: {wrongNotes.map(n => midiToNoteName(n)).join(', ')}
        </div>
      )}
    </div>
  );
}

function midiToNoteName(midi: number): string {
  const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const octave = Math.floor(midi / 12) - 1;
  const noteIndex = midi % 12;
  return `${noteNames[noteIndex]}${octave}`;
}

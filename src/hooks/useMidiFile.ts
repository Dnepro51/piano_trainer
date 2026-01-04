import { useState, useCallback } from 'react';
import { Midi } from '@tonejs/midi';
import type {
  ParsedMidiFile,
  NoteEvent,
  MidiFileNote,
  MidiTrack
} from '../types/midiPlayer';

interface UseMidiFileReturn {
  midiFile: ParsedMidiFile | null;
  noteEvents: NoteEvent[];
  isLoading: boolean;
  error: string | null;
  loadFile: (file: File) => Promise<void>;
  loadFromArrayBuffer: (buffer: ArrayBuffer, name?: string) => void;
  clear: () => void;
}

export function useMidiFile(): UseMidiFileReturn {
  const [midiFile, setMidiFile] = useState<ParsedMidiFile | null>(null);
  const [noteEvents, setNoteEvents] = useState<NoteEvent[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const parseMidi = useCallback((midi: Midi, name: string): ParsedMidiFile => {
    // Извлекаем темп (BPM)
    let bpm = 120; // default
    if (midi.header.tempos.length > 0) {
      bpm = Math.round(midi.header.tempos[0].bpm);
    }

    // Извлекаем размер
    let timeSignature: [number, number] = [4, 4]; // default
    if (midi.header.timeSignatures.length > 0) {
      const ts = midi.header.timeSignatures[0];
      timeSignature = [ts.timeSignature[0], ts.timeSignature[1]];
    }

    // Парсим треки
    const tracks: MidiTrack[] = midi.tracks
      .filter(track => track.notes.length > 0)
      .map((track, index) => {
        const notes: MidiFileNote[] = track.notes.map(note => ({
          midi: note.midi,
          time: note.time,
          duration: note.duration,
          velocity: note.velocity,
          ticks: note.ticks,
          durationTicks: note.durationTicks,
          name: note.name,
        }));

        return {
          name: track.name || `Track ${index + 1}`,
          channel: track.channel,
          notes,
          instrument: track.instrument?.name,
        };
      });

    // Собираем все ноты и сортируем по времени
    const allNotes: MidiFileNote[] = tracks
      .flatMap(t => t.notes)
      .sort((a, b) => a.time - b.time);

    return {
      name,
      duration: midi.duration,
      durationTicks: midi.durationTicks,
      ppq: midi.header.ppq,
      bpm,
      timeSignature,
      tracks,
      allNotes,
    };
  }, []);

  const groupNotesIntoEvents = useCallback((
    parsedFile: ParsedMidiFile
  ): NoteEvent[] => {
    const { allNotes, timeSignature, bpm } = parsedFile;

    if (allNotes.length === 0) return [];

    // Группируем ноты по времени (с небольшим threshold для одновременных нот)
    const threshold = 0.01; // 10ms
    const events: NoteEvent[] = [];
    let currentEvent: NoteEvent | null = null;

    // Вычисляем длительность такта в секундах
    const beatsPerMeasure = timeSignature[0];
    const secondsPerBeat = 60 / bpm;
    const secondsPerMeasure = secondsPerBeat * beatsPerMeasure;

    for (const note of allNotes) {
      if (!currentEvent || note.time - currentEvent.time > threshold) {
        // Вычисляем такт и долю
        const measure = Math.floor(note.time / secondsPerMeasure) + 1;
        const beatInMeasure = Math.floor(
          (note.time % secondsPerMeasure) / secondsPerBeat
        ) + 1;

        currentEvent = {
          time: note.time,
          ticks: note.ticks,
          notes: [note],
          measure,
          beat: beatInMeasure,
        };
        events.push(currentEvent);
      } else {
        currentEvent.notes.push(note);
      }
    }

    return events;
  }, []);

  const loadFromArrayBuffer = useCallback((buffer: ArrayBuffer, name = 'Unknown') => {
    try {
      setIsLoading(true);
      setError(null);

      const midi = new Midi(buffer);
      const parsed = parseMidi(midi, name);
      const events = groupNotesIntoEvents(parsed);

      setMidiFile(parsed);
      setNoteEvents(events);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка парсинга MIDI');
      setMidiFile(null);
      setNoteEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, [parseMidi, groupNotesIntoEvents]);

  const loadFile = useCallback(async (file: File): Promise<void> => {
    try {
      setIsLoading(true);
      setError(null);

      const buffer = await file.arrayBuffer();
      const midi = new Midi(buffer);
      const parsed = parseMidi(midi, file.name.replace(/\.mid$/i, ''));
      const events = groupNotesIntoEvents(parsed);

      setMidiFile(parsed);
      setNoteEvents(events);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Ошибка загрузки MIDI файла');
      setMidiFile(null);
      setNoteEvents([]);
    } finally {
      setIsLoading(false);
    }
  }, [parseMidi, groupNotesIntoEvents]);

  const clear = useCallback(() => {
    setMidiFile(null);
    setNoteEvents([]);
    setError(null);
  }, []);

  return {
    midiFile,
    noteEvents,
    isLoading,
    error,
    loadFile,
    loadFromArrayBuffer,
    clear,
  };
}

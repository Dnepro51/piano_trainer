import { useState, useRef, useCallback, useEffect } from 'react';
import type {
  ParsedMidiFile,
  NoteEvent,
  PlaybackPosition,
  MidiPlayerState,
  MidiPlayerSettings,
} from '../types/midiPlayer';

interface UseMidiPlaybackReturn {
  state: MidiPlayerState;
  position: PlaybackPosition;
  currentNoteEvent: NoteEvent | null;
  expectedNotes: number[];
  countInBeat: number;  // Текущий такт отсчёта (0 = не отсчёт)
  play: () => void;
  pause: () => void;
  stop: () => void;
  seek: (time: number) => void;
  advanceToNext: () => void;
}

export function useMidiPlayback(
  midiFile: ParsedMidiFile | null,
  noteEvents: NoteEvent[],
  settings: MidiPlayerSettings,
  onBeat?: (beat: number, measure: number) => void
): UseMidiPlaybackReturn {
  const [state, setState] = useState<MidiPlayerState>('idle');
  const [position, setPosition] = useState<PlaybackPosition>({
    time: 0,
    ticks: 0,
    measure: 1,
    beat: 1,
    noteEventIndex: 0,
  });
  const [currentNoteEvent, setCurrentNoteEvent] = useState<NoteEvent | null>(null);
  const [expectedNotes, setExpectedNotes] = useState<number[]>([]);
  const [countInBeat, setCountInBeat] = useState(0);

  const animationFrameRef = useRef<number | null>(null);
  const lastFrameTimeRef = useRef<number>(0);
  const playbackTimeRef = useRef<number>(0);
  const noteEventIndexRef = useRef<number>(0);
  const lastBeatRef = useRef<number>(0);
  const stateRef = useRef<MidiPlayerState>('idle'); // Ref для актуального state в tick

  // Получаем BPM
  const getBpm = useCallback(() => {
    if (!midiFile) return 120;
    return settings.useOriginalTempo ? midiFile.bpm : settings.bpm;
  }, [midiFile, settings.bpm, settings.useOriginalTempo]);

  // Секунд на долю
  const getSecondsPerBeat = useCallback(() => {
    return 60 / getBpm();
  }, [getBpm]);

  // Обработка count-in
  const processCountIn = useCallback((timestamp: number) => {
    if (!midiFile) return false;

    const deltaMs = timestamp - lastFrameTimeRef.current;
    lastFrameTimeRef.current = timestamp;

    playbackTimeRef.current += deltaMs / 1000;
    const currentTime = playbackTimeRef.current;

    const secondsPerBeat = getSecondsPerBeat();
    const totalCountInBeats = settings.countInMeasures * midiFile.timeSignature[0];
    const currentBeat = Math.floor(currentTime / secondsPerBeat) + 1;

    if (currentBeat !== lastBeatRef.current) {
      lastBeatRef.current = currentBeat;
      setCountInBeat(currentBeat);
      const measureBeat = ((currentBeat - 1) % midiFile.timeSignature[0]) + 1;
      const measure = Math.floor((currentBeat - 1) / midiFile.timeSignature[0]) + 1;
      onBeat?.(measureBeat, measure);
    }

    if (currentBeat > totalCountInBeats) {
      // Count-in завершён
      setCountInBeat(0);
      playbackTimeRef.current = 0;
      lastBeatRef.current = 0;
      return true; // Готов к воспроизведению
    }

    return false; // Ещё отсчёт
  }, [midiFile, settings.countInMeasures, getSecondsPerBeat, onBeat]);

  // Главный цикл
  const tick = useCallback((timestamp: number) => {
    if (!midiFile) return;

    const currentState = stateRef.current;

    // Count-in фаза
    if (currentState === 'count-in') {
      const countInDone = processCountIn(timestamp);
      if (countInDone) {
        const newState = settings.waitMode ? 'waiting' : 'playing';
        stateRef.current = newState;
        setState(newState);
        // В waitMode сразу показываем первую ноту
        if (settings.waitMode && noteEvents.length > 0) {
          const firstEvent = noteEvents[0];
          setCurrentNoteEvent(firstEvent);
          setExpectedNotes(firstEvent.notes.map(n => n.midi));
        }
      }
      animationFrameRef.current = requestAnimationFrame(tick);
      return;
    }

    // Wait mode — ничего не делаем, ждём ввода
    if (currentState === 'waiting') {
      return;
    }

    // Playing mode — воспроизведение по времени
    if (currentState !== 'playing') return;

    const deltaMs = timestamp - lastFrameTimeRef.current;
    lastFrameTimeRef.current = timestamp;

    const bpmRatio = settings.useOriginalTempo ? 1 : settings.bpm / midiFile.bpm;
    playbackTimeRef.current += (deltaMs / 1000) * bpmRatio;
    const currentTime = playbackTimeRef.current;

    // Проверяем beat для метронома
    const secondsPerBeat = getSecondsPerBeat();
    const currentBeat = Math.floor(currentTime / secondsPerBeat) + 1;
    if (currentBeat !== lastBeatRef.current) {
      lastBeatRef.current = currentBeat;
      const measureBeat = ((currentBeat - 1) % midiFile.timeSignature[0]) + 1;
      const measure = Math.floor((currentBeat - 1) / midiFile.timeSignature[0]) + 1;
      onBeat?.(measureBeat, measure);
    }

    // Конец файла
    if (currentTime >= midiFile.duration) {
      stateRef.current = 'complete';
      setState('complete');
      return;
    }

    // Ищем текущее событие
    const eventIndex = noteEventIndexRef.current;
    if (eventIndex < noteEvents.length) {
      const event = noteEvents[eventIndex];

      // Если мы прошли это событие — переходим к следующему
      if (currentTime >= event.time) {
        setCurrentNoteEvent(event);
        setExpectedNotes(event.notes.map(n => n.midi));
        noteEventIndexRef.current = eventIndex + 1;
      }
    }

    // Обновляем позицию
    const beatsPerMeasure = midiFile.timeSignature[0];
    const secondsPerMeasure = secondsPerBeat * beatsPerMeasure;
    const measure = Math.floor(currentTime / secondsPerMeasure) + 1;
    const beat = Math.floor((currentTime % secondsPerMeasure) / secondsPerBeat) + 1;

    setPosition({
      time: currentTime,
      ticks: 0,
      measure,
      beat,
      noteEventIndex: noteEventIndexRef.current,
    });

    animationFrameRef.current = requestAnimationFrame(tick);
  }, [midiFile, noteEvents, settings, getSecondsPerBeat, processCountIn, onBeat]);

  // Play
  const play = useCallback(() => {
    if (!midiFile || noteEvents.length === 0) return;

    // Сброс
    playbackTimeRef.current = 0;
    noteEventIndexRef.current = 0;
    lastBeatRef.current = 0;
    setCurrentNoteEvent(null);
    setExpectedNotes([]);

    // Начинаем с count-in или сразу играем
    if (settings.countInMeasures > 0) {
      stateRef.current = 'count-in';
      setState('count-in');
      setCountInBeat(1);
    } else if (settings.waitMode) {
      // Сразу в wait mode с первой нотой
      const firstEvent = noteEvents[0];
      setCurrentNoteEvent(firstEvent);
      setExpectedNotes(firstEvent.notes.map(n => n.midi));
      stateRef.current = 'waiting';
      setState('waiting');
      return;
    } else {
      stateRef.current = 'playing';
      setState('playing');
    }

    lastFrameTimeRef.current = performance.now();
    animationFrameRef.current = requestAnimationFrame(tick);
  }, [midiFile, noteEvents, settings.countInMeasures, settings.waitMode, tick]);

  // Pause
  const pause = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    stateRef.current = 'paused';
    setState('paused');
  }, []);

  // Stop
  const stop = useCallback(() => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    playbackTimeRef.current = 0;
    noteEventIndexRef.current = 0;
    lastBeatRef.current = 0;
    setCountInBeat(0);
    setPosition({ time: 0, ticks: 0, measure: 1, beat: 1, noteEventIndex: 0 });
    setCurrentNoteEvent(null);
    setExpectedNotes([]);
    stateRef.current = 'ready';
    setState('ready');
  }, []);

  // Seek
  const seek = useCallback((time: number) => {
    if (!midiFile) return;
    const clampedTime = Math.max(0, Math.min(time, midiFile.duration));
    playbackTimeRef.current = clampedTime;

    // Найти нужный eventIndex
    let idx = 0;
    for (let i = 0; i < noteEvents.length; i++) {
      if (noteEvents[i].time <= clampedTime) {
        idx = i + 1;
      } else {
        break;
      }
    }
    noteEventIndexRef.current = idx;
  }, [midiFile, noteEvents]);

  // Advance (для wait mode)
  const advanceToNext = useCallback(() => {
    noteEventIndexRef.current++;

    if (noteEventIndexRef.current >= noteEvents.length) {
      setState('complete');
      setCurrentNoteEvent(null);
      setExpectedNotes([]);
      return;
    }

    const nextEvent = noteEvents[noteEventIndexRef.current];
    setCurrentNoteEvent(nextEvent);
    setExpectedNotes(nextEvent.notes.map(n => n.midi));
    // Остаёмся в waiting
  }, [noteEvents]);

  // При загрузке файла
  useEffect(() => {
    if (midiFile && noteEvents.length > 0) {
      stateRef.current = 'ready';
      setState('ready');
    } else {
      stateRef.current = 'idle';
      setState('idle');
    }
  }, [midiFile, noteEvents]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (animationFrameRef.current) {
        cancelAnimationFrame(animationFrameRef.current);
      }
    };
  }, []);

  return {
    state,
    position,
    currentNoteEvent,
    expectedNotes,
    countInBeat,
    play,
    pause,
    stop,
    seek,
    advanceToNext,
  };
}

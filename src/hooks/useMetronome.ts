import { useState, useRef, useCallback, useEffect } from 'react';
import * as Tone from 'tone';

interface UseMetronomeReturn {
  isPlaying: boolean;
  currentBeat: number;      // 1-based
  currentMeasure: number;   // 1-based
  start: () => void;
  stop: () => void;
  setBpm: (bpm: number) => void;
  setTimeSignature: (numerator: number, denominator: number) => void;
  setVolume: (volume: number) => void;
  reset: () => void;
  playClick: (isAccent: boolean) => void;  // Для ручного воспроизведения клика
}

export function useMetronome(
  initialBpm: number = 120,
  initialTimeSignature: [number, number] = [4, 4]
): UseMetronomeReturn {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentBeat, setCurrentBeat] = useState(1);
  const [currentMeasure, setCurrentMeasure] = useState(1);
  const [bpm, setBpmState] = useState(initialBpm);
  const [timeSignature, setTimeSignatureState] = useState(initialTimeSignature);
  const [volume, setVolumeState] = useState(0.5);

  const synthRef = useRef<Tone.MembraneSynth | null>(null);
  const intervalRef = useRef<number | null>(null);
  const beatRef = useRef(1);
  const measureRef = useRef(1);

  // Инициализация синтезатора
  useEffect(() => {
    synthRef.current = new Tone.MembraneSynth({
      pitchDecay: 0.008,
      octaves: 2,
      envelope: {
        attack: 0.001,
        decay: 0.2,
        sustain: 0,
        release: 0.1,
      },
    }).toDestination();

    return () => {
      synthRef.current?.dispose();
    };
  }, []);

  // Обновление громкости
  useEffect(() => {
    if (synthRef.current) {
      // Конвертируем 0-1 в децибелы (-40 до 0)
      synthRef.current.volume.value = volume > 0 ? -40 + volume * 40 : -Infinity;
    }
  }, [volume]);

  const playClick = useCallback((isAccent: boolean) => {
    if (!synthRef.current) return;

    // Запускаем аудио контекст если нужно
    if (Tone.context.state !== 'running') {
      Tone.start();
    }

    // Высокий тон для первой доли, низкий для остальных
    const pitch = isAccent ? 'C5' : 'C4';
    synthRef.current.triggerAttackRelease(pitch, '32n');
  }, []);

  const tick = useCallback(() => {
    const isAccent = beatRef.current === 1;
    playClick(isAccent);

    setCurrentBeat(beatRef.current);
    setCurrentMeasure(measureRef.current);

    // Следующая доля
    beatRef.current++;
    if (beatRef.current > timeSignature[0]) {
      beatRef.current = 1;
      measureRef.current++;
    }
  }, [playClick, timeSignature]);

  const start = useCallback(() => {
    if (isPlaying) return;

    // Запускаем аудио
    if (Tone.context.state !== 'running') {
      Tone.start();
    }

    setIsPlaying(true);

    // Сразу первый клик
    tick();

    // Интервал для следующих
    const intervalMs = (60 / bpm) * 1000;
    intervalRef.current = window.setInterval(tick, intervalMs);
  }, [isPlaying, bpm, tick]);

  const stop = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsPlaying(false);
  }, []);

  const reset = useCallback(() => {
    stop();
    beatRef.current = 1;
    measureRef.current = 1;
    setCurrentBeat(1);
    setCurrentMeasure(1);
  }, [stop]);

  const setBpm = useCallback((newBpm: number) => {
    setBpmState(newBpm);

    // Если играет - перезапускаем с новым темпом
    if (isPlaying && intervalRef.current) {
      clearInterval(intervalRef.current);
      const intervalMs = (60 / newBpm) * 1000;
      intervalRef.current = window.setInterval(tick, intervalMs);
    }
  }, [isPlaying, tick]);

  const setTimeSignature = useCallback((numerator: number, denominator: number) => {
    setTimeSignatureState([numerator, denominator]);
  }, []);

  const setVolume = useCallback((vol: number) => {
    setVolumeState(Math.max(0, Math.min(1, vol)));
  }, []);

  // Cleanup
  useEffect(() => {
    return () => {
      if (intervalRef.current) {
        clearInterval(intervalRef.current);
      }
    };
  }, []);

  return {
    isPlaying,
    currentBeat,
    currentMeasure,
    start,
    stop,
    setBpm,
    setTimeSignature,
    setVolume,
    reset,
    playClick,
  };
}

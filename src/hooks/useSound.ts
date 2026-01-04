import { useEffect, useRef, useState, useCallback } from 'react';
import * as Tone from 'tone';

export function useSound() {
  const [enabled, setEnabled] = useState(true);
  const [isReady, setIsReady] = useState(false);
  const synthRef = useRef<Tone.PolySynth | null>(null);

  // Инициализация синтезатора
  useEffect(() => {
    // Создаём полифонический синтезатор (можно играть несколько нот)
    synthRef.current = new Tone.PolySynth(Tone.Synth, {
      oscillator: {
        type: 'triangle',
      },
      envelope: {
        attack: 0.02,
        decay: 0.1,
        sustain: 0.3,
        release: 0.8,
      },
    }).toDestination();

    // Уменьшаем громкость
    synthRef.current.volume.value = -6;

    setIsReady(true);

    return () => {
      if (synthRef.current) {
        synthRef.current.dispose();
      }
    };
  }, []);

  // Преобразование MIDI-номера в название ноты
  const midiToNoteName = (midiNote: number): string => {
    return Tone.Frequency(midiNote, 'midi').toNote();
  };

  // Воспроизведение ноты
  const playNote = useCallback((midiNote: number, velocity: number = 0.7) => {
    if (!enabled || !synthRef.current || !isReady) return;

    // Запускаем аудио контекст (требуется после пользовательского действия)
    if (Tone.context.state !== 'running') {
      Tone.start();
    }

    const noteName = midiToNoteName(midiNote);
    synthRef.current.triggerAttack(noteName, Tone.now(), velocity);
  }, [enabled, isReady]);

  // Остановка ноты
  const stopNote = useCallback((midiNote: number) => {
    if (!synthRef.current || !isReady) return;

    const noteName = midiToNoteName(midiNote);
    synthRef.current.triggerRelease(noteName, Tone.now());
  }, [isReady]);

  // Остановка всех нот
  const stopAllNotes = useCallback(() => {
    if (!synthRef.current || !isReady) return;
    synthRef.current.releaseAll();
  }, [isReady]);

  // Включение/выключение звука
  const toggleSound = useCallback(() => {
    setEnabled(prev => !prev);
  }, []);

  return {
    enabled,
    isReady,
    playNote,
    stopNote,
    stopAllNotes,
    toggleSound,
    setEnabled,
  };
}

import { useState, useEffect } from 'react'
import { useMidi } from './hooks/useMidi'
import { useSound } from './hooks/useSound'
import { SheetMusic } from './components/SheetMusic'
import { SingleNoteExercise } from './components/SingleNoteExercise'
import { ExerciseResults } from './components/ExerciseResults'
import { KeyboardSetup } from './components/KeyboardSetup'
import { MidiPlayer } from './components/MidiPlayer'
import { DEFAULT_EXERCISE_SETTINGS } from './types/exercise'
import { midiToNoteName } from './utils/noteHelpers'
import type { ExerciseResult, ExerciseSettings } from './types/exercise'
import './App.css'

type AppMode = 'home' | 'single-note' | 'results' | 'keyboard-setup' | 'midi-player';

// Загрузка настроек из localStorage
function loadKeyboardRange(): { min: number; max: number } {
  try {
    const saved = localStorage.getItem('keyboardRange');
    if (saved) {
      return JSON.parse(saved);
    }
  } catch (e) {
    // ignore
  }
  return { min: 36, max: 84 }; // Дефолт: 49 клавиш (C2-C6)
}

// Сохранение настроек в localStorage
function saveKeyboardRange(min: number, max: number) {
  localStorage.setItem('keyboardRange', JSON.stringify({ min, max }));
}

function App() {
  const [mode, setMode] = useState<AppMode>('home');
  const [exerciseResult, setExerciseResult] = useState<ExerciseResult | null>(null);
  const [keyboardRange, setKeyboardRange] = useState(loadKeyboardRange);

  const {
    enabled,
    devices,
    selectedDevice,
    activeNotes,
    lastNote,
    error,
    selectDevice,
    setOnNoteOn,
    setOnNoteOff,
  } = useMidi();

  const {
    enabled: soundEnabled,
    playNote,
    stopNote,
    toggleSound,
  } = useSound();

  // Подписываемся на MIDI события для звука
  useEffect(() => {
    if (soundEnabled) {
      setOnNoteOn((note) => {
        playNote(note.note, note.velocity);
      });
      setOnNoteOff((noteNumber) => {
        stopNote(noteNumber);
      });
    } else {
      setOnNoteOn(null);
      setOnNoteOff(null);
    }

    return () => {
      setOnNoteOn(null);
      setOnNoteOff(null);
    };
  }, [soundEnabled, playNote, stopNote, setOnNoteOn, setOnNoteOff]);

  const handleExerciseComplete = (result: ExerciseResult) => {
    setExerciseResult(result);
    setMode('results');
  };

  const handleKeyboardSetupComplete = (min: number, max: number) => {
    setKeyboardRange({ min, max });
    saveKeyboardRange(min, max);
    setMode('home');
  };

  // Настройки упражнения с учётом диапазона клавиатуры
  const exerciseSettings: ExerciseSettings = {
    ...DEFAULT_EXERCISE_SETTINGS,
    minNote: keyboardRange.min,
    maxNote: keyboardRange.max,
  };

  // Количество клавиш для отображения
  const keyCount = keyboardRange.max - keyboardRange.min + 1;

  if (error) {
    return (
      <div className="app">
        <h1>Piano Trainer</h1>
        <div className="error-box">
          <h2>MIDI Error</h2>
          <p>{error}</p>
          <p>Make sure you're using Chrome, Edge, or Firefox.</p>
        </div>
      </div>
    );
  }

  if (!enabled) {
    return (
      <div className="app">
        <h1>Piano Trainer</h1>
        <div className="loading">
          <p>Initializing MIDI...</p>
          <p>Please allow MIDI access when prompted.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="app">
      <h1>Piano Trainer</h1>

      {/* Панель управления - всегда видна */}
      <div className="controls">
        <div className="device-selector">
          <label>MIDI: </label>
          <select
            value={selectedDevice?.id || ''}
            onChange={(e) => selectDevice(e.target.value)}
          >
            {devices.map((device) => (
              <option key={device.id} value={device.id}>
                {device.name}
              </option>
            ))}
          </select>
        </div>

        <button
          className={`sound-toggle ${soundEnabled ? 'on' : 'off'}`}
          onClick={toggleSound}
        >
          {soundEnabled ? 'Sound ON' : 'Sound OFF'}
        </button>

        <button
          className="setup-keyboard-btn"
          onClick={() => setMode('keyboard-setup')}
          title="Setup keyboard range"
        >
          {midiToNoteName(keyboardRange.min)} - {midiToNoteName(keyboardRange.max)}
        </button>
      </div>

      {/* Режим: Главная */}
      {mode === 'home' && (
        <div className="home">
          {/* Нотный стан для свободной игры */}
          <SheetMusic notes={activeNotes.map(n => n.note)} width={500} />

          {/* Визуальная клавиатура */}
          <div className="keyboard-visual">
            <div className="keys">
              {Array.from({ length: keyCount }, (_, i) => {
                const midiNote = keyboardRange.min + i;
                const isBlack = [1, 3, 6, 8, 10].includes(midiNote % 12);
                const isActive = activeNotes.some(n => n.note === midiNote);

                return (
                  <div
                    key={midiNote}
                    className={`key ${isBlack ? 'black' : 'white'} ${isActive ? 'active' : ''}`}
                  />
                );
              })}
            </div>
          </div>

          {/* Меню режимов */}
          <div className="mode-menu">
            <h2>Exercises</h2>
            <div className="mode-buttons">
              <button onClick={() => setMode('single-note')}>
                Single Notes
              </button>
              <button onClick={() => setMode('midi-player')}>
                MIDI Player
              </button>
              <button disabled>Intervals (soon)</button>
              <button disabled>Chords (soon)</button>
            </div>
          </div>
        </div>
      )}

      {/* Режим: Настройка клавиатуры */}
      {mode === 'keyboard-setup' && (
        <KeyboardSetup
          lastNote={lastNote}
          currentMin={keyboardRange.min}
          currentMax={keyboardRange.max}
          onComplete={handleKeyboardSetupComplete}
          onCancel={() => setMode('home')}
        />
      )}

      {/* Режим: Одиночные ноты */}
      {mode === 'single-note' && (
        <SingleNoteExercise
          initialSettings={exerciseSettings}
          lastNote={lastNote}
          onComplete={handleExerciseComplete}
          onExit={() => setMode('home')}
        />
      )}

      {/* Режим: Результаты */}
      {mode === 'results' && exerciseResult && (
        <ExerciseResults
          result={exerciseResult}
          onClose={() => setMode('home')}
        />
      )}

      {/* Режим: MIDI Плеер */}
      {mode === 'midi-player' && (
        <MidiPlayer
          lastNote={lastNote}
          activeNotes={activeNotes}
          onExit={() => setMode('home')}
          playNote={soundEnabled ? playNote : undefined}
          stopNote={soundEnabled ? stopNote : undefined}
        />
      )}
    </div>
  );
}

export default App

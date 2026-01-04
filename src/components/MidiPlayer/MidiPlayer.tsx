import { useState, useEffect, useCallback, useRef } from 'react';
import { useMidiFile } from '../../hooks/useMidiFile';
import { useMidiPlayback } from '../../hooks/useMidiPlayback';
import { useMetronome } from '../../hooks/useMetronome';
import { MidiFileLoader } from './MidiFileLoader';
import { MidiPlayerControls } from './MidiPlayerControls';
import { MidiPlayerSettings } from './MidiPlayerSettings';
import { MidiSheetMusic } from './MidiSheetMusic';
import type { MidiNote } from '../../types/midi';
import type { MidiPlayerSettings as Settings } from '../../types/midiPlayer';
import './MidiPlayer.css';

interface MidiPlayerProps {
  lastNote: MidiNote | null;
  activeNotes: MidiNote[];
  onExit: () => void;
  playNote?: (midi: number, velocity?: number) => void;
  stopNote?: (midi: number) => void;
}

const defaultSettings: Settings = {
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

export function MidiPlayer({
  lastNote,
  activeNotes,
  onExit,
  playNote,
  stopNote,
}: MidiPlayerProps) {
  const [settings, setSettings] = useState<Settings>(defaultSettings);
  const [playedNotes, setPlayedNotes] = useState<Map<number, 'correct' | 'wrong'>>(new Map());
  const [showSettings, setShowSettings] = useState(false);

  const processedNoteRef = useRef<number | null>(null);

  // Hooks
  const {
    midiFile,
    noteEvents,
    isLoading,
    error,
    loadFile,
    clear,
  } = useMidiFile();

  const metronome = useMetronome(
    settings.useOriginalTempo ? midiFile?.bpm || 120 : settings.bpm,
    midiFile?.timeSignature || [4, 4]
  );

  // Callback для ударов метронома (count-in и playback)
  const handleBeat = useCallback((beat: number, _measure: number) => {
    if (settings.metronomeEnabled) {
      metronome.playClick(beat === 1); // Акцент на первую долю
    }
  }, [settings.metronomeEnabled, metronome]);

  const {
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
  } = useMidiPlayback(midiFile, noteEvents, settings, handleBeat);

  // Синхронизация BPM с файлом
  useEffect(() => {
    if (midiFile && settings.useOriginalTempo) {
      setSettings(prev => ({ ...prev, bpm: midiFile.bpm }));
    }
  }, [midiFile, settings.useOriginalTempo]);

  // Метроном
  useEffect(() => {
    if (settings.metronomeEnabled) {
      metronome.setVolume(settings.metronomeVolume);
    }
  }, [settings.metronomeEnabled, settings.metronomeVolume]);

  // Метроном теперь управляется через onBeat callback в useMidiPlayback
  // Не нужно запускать/останавливать автоматический метроном

  // Wait mode: проверка нажатых нот
  useEffect(() => {
    if (state !== 'waiting' || !lastNote || expectedNotes.length === 0) return;
    if (processedNoteRef.current === lastNote.timestamp) return;
    processedNoteRef.current = lastNote.timestamp;

    const pressedNote = lastNote.note;

    // Помечаем сыгранную ноту
    const newPlayedNotes = new Map(playedNotes);
    if (expectedNotes.includes(pressedNote)) {
      newPlayedNotes.set(pressedNote, 'correct');
    } else {
      newPlayedNotes.set(pressedNote, 'wrong');
    }
    setPlayedNotes(newPlayedNotes);

    // Проверяем, все ли ожидаемые ноты сыграны правильно
    const allExpectedPlayed = expectedNotes.every(note =>
      newPlayedNotes.get(note) === 'correct'
    );

    if (allExpectedPlayed) {
      // Переходим к следующему событию
      setTimeout(() => {
        advanceToNext();
      }, 150);
    }
  }, [lastNote, state, expectedNotes, advanceToNext]);

  // Auto-advance timeout
  useEffect(() => {
    if (state !== 'waiting' || !settings.waitTimeout) return;

    const timer = setTimeout(() => {
      // Помечаем ожидаемые ноты как пропущенные
      const newPlayedNotes = new Map(playedNotes);
      for (const midi of expectedNotes) {
        if (!newPlayedNotes.has(midi)) {
          newPlayedNotes.set(midi, 'wrong');
        }
      }
      setPlayedNotes(newPlayedNotes);
      advanceToNext();
    }, settings.waitTimeout);

    return () => clearTimeout(timer);
  }, [state, settings.waitTimeout, expectedNotes, playedNotes, advanceToNext]);

  // Auto play notes
  useEffect(() => {
    if (!settings.autoPlayNotes || !currentNoteEvent || !playNote) return;

    for (const note of currentNoteEvent.notes) {
      playNote(note.midi, note.velocity * settings.playbackVolume);
    }

    // Останавливаем ноты после их длительности
    const maxDuration = Math.max(...currentNoteEvent.notes.map(n => n.duration));
    const timer = setTimeout(() => {
      if (stopNote) {
        for (const note of currentNoteEvent.notes) {
          stopNote(note.midi);
        }
      }
    }, maxDuration * 1000);

    return () => clearTimeout(timer);
  }, [currentNoteEvent, settings.autoPlayNotes, settings.playbackVolume, playNote, stopNote]);

  // Handlers
  const handleBpmChange = useCallback((bpm: number) => {
    setSettings(prev => ({ ...prev, bpm }));
    metronome.setBpm(bpm);
  }, [metronome]);

  const handleUseOriginalTempoChange = useCallback((use: boolean) => {
    setSettings(prev => ({ ...prev, useOriginalTempo: use }));
    if (use && midiFile) {
      metronome.setBpm(midiFile.bpm);
    }
  }, [midiFile, metronome]);

  const handleStop = useCallback(() => {
    stop();
    setPlayedNotes(new Map());
    metronome.reset();
  }, [stop, metronome]);

  const handleNewFile = useCallback(() => {
    clear();
    setPlayedNotes(new Map());
    metronome.reset();
  }, [clear, metronome]);

  return (
    <div className="midi-player">
      <div className="midi-player-header">
        <button className="back-btn" onClick={onExit}>
          ← Назад
        </button>
        <h2>MIDI Плеер</h2>
        {midiFile && (
          <button className="settings-btn" onClick={() => setShowSettings(!showSettings)}>
            ⚙️
          </button>
        )}
      </div>

      {!midiFile ? (
        <MidiFileLoader
          onFileLoad={loadFile}
          isLoading={isLoading}
          error={error}
        />
      ) : (
        <div className="midi-player-content">
          {/* Информация о файле */}
          <div className="file-info">
            <span className="file-name">{midiFile.name}</span>
            <span className="file-meta">
              {midiFile.bpm} BPM • {midiFile.timeSignature.join('/')} •
              {noteEvents.length} нот
            </span>
            <button className="new-file-btn" onClick={handleNewFile}>
              Другой файл
            </button>
          </div>

          {/* Нотный стан */}
          <MidiSheetMusic
            noteEvents={noteEvents}
            position={position}
            expectedNotes={expectedNotes}
            playedNotes={playedNotes}
            activeNotes={activeNotes.map(n => n.note)}
            showHints={settings.showHints}
            timeSignature={midiFile.timeSignature}
          />

          {/* Count-in визуал */}
          {state === 'count-in' && countInBeat > 0 && (
            <div className="count-in-overlay">
              <div className="count-in-number">{countInBeat}</div>
              <div className="count-in-text">Приготовьтесь...</div>
            </div>
          )}

          {/* Метроном визуал */}
          {settings.metronomeEnabled && (state === 'playing' || state === 'waiting') && (
            <div className="metronome-visual">
              {Array.from({ length: midiFile.timeSignature[0] }).map((_, i) => (
                <div
                  key={i}
                  className={`beat-indicator ${position.beat === i + 1 ? 'active' : ''}`}
                >
                  {i + 1}
                </div>
              ))}
            </div>
          )}

          {/* Контролы */}
          <MidiPlayerControls
            state={state}
            position={position}
            midiFile={midiFile}
            bpm={settings.bpm}
            useOriginalTempo={settings.useOriginalTempo}
            onPlay={play}
            onPause={pause}
            onStop={handleStop}
            onSeek={seek}
            onBpmChange={handleBpmChange}
            onUseOriginalTempoChange={handleUseOriginalTempoChange}
          />

          {/* Панель настроек */}
          {showSettings && (
            <div className="settings-panel">
              <MidiPlayerSettings
                settings={settings}
                onChange={setSettings}
              />
            </div>
          )}

          {/* Debug info */}
          <div className="debug-info" style={{ padding: '10px', background: '#f0f0f0', borderRadius: '4px', marginTop: '10px', fontSize: '12px' }}>
            <div>State: <strong>{state}</strong> | Mode: <strong>{settings.waitMode ? 'Practice' : 'Performance'}</strong></div>
            <div>Expected notes: <strong>{expectedNotes.join(', ') || 'none'}</strong></div>
            <div>Active notes: <strong>{activeNotes.map(n => n.note).join(', ') || 'none'}</strong></div>
            <div>Last played: <strong>{lastNote ? `${lastNote.note} (${lastNote.name})` : 'none'}</strong></div>
            {countInBeat > 0 && <div>Count-in beat: <strong>{countInBeat}</strong></div>}
          </div>

          {/* Статус */}
          {state === 'complete' && (
            <div className="completion-message">
              🎉 Отлично! Вы прошли весь трек.
              <button onClick={handleStop}>Сначала</button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

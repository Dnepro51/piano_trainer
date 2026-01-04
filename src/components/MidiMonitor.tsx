import { useEffect } from 'react';
import { useMidi } from '../hooks/useMidi';
import { useSound } from '../hooks/useSound';
import { SheetMusic } from './SheetMusic';
import './MidiMonitor.css';

export function MidiMonitor() {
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

  // Подписываемся на MIDI события для воспроизведения звука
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

  if (error) {
    return (
      <div className="midi-monitor error">
        <h2>MIDI Error</h2>
        <p>{error}</p>
        <p className="hint">
          Make sure you're using Chrome, Edge, or Firefox.
          <br />
          Safari is not supported.
        </p>
      </div>
    );
  }

  if (!enabled) {
    return (
      <div className="midi-monitor loading">
        <h2>Initializing MIDI...</h2>
        <p>Please allow MIDI access when prompted.</p>
      </div>
    );
  }

  return (
    <div className="midi-monitor">
      <h2>MIDI Monitor</h2>

      {/* Панель управления */}
      <div className="controls">
        {/* Выбор устройства */}
        <div className="device-selector">
          <label>MIDI Device: </label>
          {devices.length === 0 ? (
            <span className="no-devices">No MIDI devices found</span>
          ) : (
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
          )}
        </div>

        {/* Кнопка звука */}
        <button
          className={`sound-toggle ${soundEnabled ? 'on' : 'off'}`}
          onClick={toggleSound}
        >
          {soundEnabled ? 'Sound ON' : 'Sound OFF'}
        </button>
      </div>

      {/* Нотный стан */}
      <SheetMusic notes={activeNotes.map(n => n.note)} width={500} />

      {/* Последняя нажатая нота */}
      <div className="last-note">
        <h3>Last Note</h3>
        {lastNote ? (
          <div className="note-display">
            <span className="note-name">{lastNote.name}</span>
            <span className="note-number">MIDI: {lastNote.note}</span>
            <span className="note-velocity">
              Velocity: {Math.round(lastNote.velocity * 127)}
            </span>
          </div>
        ) : (
          <p className="waiting">Press a key...</p>
        )}
      </div>

      {/* Активные ноты */}
      <div className="active-notes">
        <h3>Active Notes ({activeNotes.length})</h3>
        <div className="notes-list">
          {activeNotes.map((note, index) => (
            <span key={`${note.note}-${index}`} className="active-note">
              {note.name}
            </span>
          ))}
          {activeNotes.length === 0 && (
            <span className="no-notes">-</span>
          )}
        </div>
      </div>

      {/* Визуальная клавиатура */}
      <div className="keyboard-visual">
        <h3>Keyboard</h3>
        <div className="keys">
          {Array.from({ length: 49 }, (_, i) => {
            const midiNote = 36 + i; // C2 to C6
            const isBlack = [1, 3, 6, 8, 10].includes(midiNote % 12);
            const isActive = activeNotes.some(n => n.note === midiNote);

            return (
              <div
                key={midiNote}
                className={`key ${isBlack ? 'black' : 'white'} ${isActive ? 'active' : ''}`}
                title={`MIDI ${midiNote}`}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
}

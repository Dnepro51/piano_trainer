import { useState, useEffect } from 'react';
import { midiToNoteName } from '../utils/noteHelpers';
import type { MidiNote } from '../types/midi';
import './KeyboardSetup.css';

interface KeyboardSetupProps {
  lastNote: MidiNote | null;
  currentMin: number;
  currentMax: number;
  onComplete: (minNote: number, maxNote: number) => void;
  onCancel: () => void;
}

type SetupStep = 'lowest' | 'highest' | 'confirm';

export function KeyboardSetup({ lastNote, currentMin, currentMax, onComplete, onCancel }: KeyboardSetupProps) {
  const [step, setStep] = useState<SetupStep>('lowest');
  const [lowestNote, setLowestNote] = useState<number | null>(null);
  const [highestNote, setHighestNote] = useState<number | null>(null);
  const [lastProcessedTimestamp, setLastProcessedTimestamp] = useState<number>(0);

  // Обработка нажатия клавиши
  useEffect(() => {
    if (!lastNote || lastNote.timestamp === lastProcessedTimestamp) return;
    setLastProcessedTimestamp(lastNote.timestamp);

    if (step === 'lowest') {
      setLowestNote(lastNote.note);
      setStep('highest');
    } else if (step === 'highest') {
      // Проверяем что highest > lowest
      if (lowestNote !== null && lastNote.note > lowestNote) {
        setHighestNote(lastNote.note);
        setStep('confirm');
      } else if (lowestNote !== null && lastNote.note <= lowestNote) {
        // Если нажали ниже или равно — начинаем сначала
        setLowestNote(lastNote.note);
        setStep('highest');
      }
    }
  }, [lastNote, step, lowestNote, lastProcessedTimestamp]);

  const handleConfirm = () => {
    if (lowestNote !== null && highestNote !== null) {
      onComplete(lowestNote, highestNote);
    }
  };

  const handleReset = () => {
    setStep('lowest');
    setLowestNote(null);
    setHighestNote(null);
  };

  return (
    <div className="keyboard-setup">
      <div className="setup-header">
        <h3>Keyboard Range Setup</h3>
        <button className="cancel-btn" onClick={onCancel}>Cancel</button>
      </div>

      <div className="setup-content">
        {step === 'lowest' && (
          <div className="setup-step">
            <div className="step-icon">1</div>
            <div className="step-info">
              <h4>Press the LOWEST key</h4>
              <p>Press the leftmost key on your keyboard</p>
            </div>
            {lowestNote === null && (
              <div className="waiting-indicator">Waiting for input...</div>
            )}
          </div>
        )}

        {step === 'highest' && (
          <div className="setup-step">
            <div className="step-icon">2</div>
            <div className="step-info">
              <h4>Press the HIGHEST key</h4>
              <p>Press the rightmost key on your keyboard</p>
            </div>
            <div className="detected-note">
              Lowest: <strong>{lowestNote !== null ? midiToNoteName(lowestNote) : '...'}</strong>
            </div>
          </div>
        )}

        {step === 'confirm' && lowestNote !== null && highestNote !== null && (
          <div className="setup-confirm">
            <div className="range-display">
              <div className="range-note">
                <span className="range-label">Lowest</span>
                <span className="range-value">{midiToNoteName(lowestNote)}</span>
                <span className="range-midi">MIDI {lowestNote}</span>
              </div>
              <div className="range-arrow">→</div>
              <div className="range-note">
                <span className="range-label">Highest</span>
                <span className="range-value">{midiToNoteName(highestNote)}</span>
                <span className="range-midi">MIDI {highestNote}</span>
              </div>
            </div>
            <div className="range-info">
              {highestNote - lowestNote + 1} keys ({Math.floor((highestNote - lowestNote) / 12)} octaves)
            </div>
            <div className="confirm-buttons">
              <button className="confirm-btn" onClick={handleConfirm}>Confirm</button>
              <button className="reset-btn" onClick={handleReset}>Try Again</button>
            </div>
          </div>
        )}

        {/* Текущий диапазон */}
        <div className="current-range">
          <span>Current range: </span>
          <strong>{midiToNoteName(currentMin)}</strong>
          <span> to </span>
          <strong>{midiToNoteName(currentMax)}</strong>
        </div>
      </div>
    </div>
  );
}

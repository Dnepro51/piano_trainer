import { useCallback } from 'react';
import type { MidiPlayerState, PlaybackPosition, ParsedMidiFile } from '../../types/midiPlayer';

interface MidiPlayerControlsProps {
  state: MidiPlayerState;
  position: PlaybackPosition;
  midiFile: ParsedMidiFile;
  bpm: number;
  useOriginalTempo: boolean;
  onPlay: () => void;
  onPause: () => void;
  onStop: () => void;
  onSeek: (time: number) => void;
  onBpmChange: (bpm: number) => void;
  onUseOriginalTempoChange: (use: boolean) => void;
}

function formatTime(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export function MidiPlayerControls({
  state,
  position,
  midiFile,
  bpm,
  useOriginalTempo,
  onPlay,
  onPause,
  onStop,
  onSeek,
  onBpmChange,
  onUseOriginalTempoChange,
}: MidiPlayerControlsProps) {
  const isPlaying = state === 'playing';
  const isWaiting = state === 'waiting';

  const handleProgressClick = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const percentage = x / rect.width;
    const newTime = percentage * midiFile.duration;
    onSeek(newTime);
  }, [midiFile.duration, onSeek]);

  const handleBpmInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const value = parseInt(e.target.value, 10);
    if (!isNaN(value) && value >= 20 && value <= 300) {
      onBpmChange(value);
    }
  }, [onBpmChange]);

  const progress = midiFile.duration > 0
    ? (position.time / midiFile.duration) * 100
    : 0;

  return (
    <div className="midi-player-controls">
      {/* Транспортные кнопки */}
      <div className="transport-buttons">
        {isPlaying || isWaiting ? (
          <button className="control-btn pause" onClick={onPause} title="Пауза">
            ⏸
          </button>
        ) : (
          <button className="control-btn play" onClick={onPlay} title="Воспроизвести">
            ▶
          </button>
        )}
        <button className="control-btn stop" onClick={onStop} title="Стоп">
          ⏹
        </button>
      </div>

      {/* Прогресс бар */}
      <div className="progress-container">
        <div className="time-display">
          {formatTime(position.time)} / {formatTime(midiFile.duration)}
        </div>
        <div
          className="progress-bar"
          onClick={handleProgressClick}
        >
          <div
            className="progress-fill"
            style={{ width: `${progress}%` }}
          />
          <div
            className="progress-handle"
            style={{ left: `${progress}%` }}
          />
        </div>
        <div className="position-display">
          Такт {position.measure}, Доля {position.beat}
        </div>
      </div>

      {/* BPM контроль */}
      <div className="bpm-control">
        <label className="bpm-label">
          <input
            type="checkbox"
            checked={useOriginalTempo}
            onChange={(e) => onUseOriginalTempoChange(e.target.checked)}
          />
          Оригинальный темп ({midiFile.bpm} BPM)
        </label>

        {!useOriginalTempo && (
          <div className="bpm-input-group">
            <input
              type="range"
              min="20"
              max="300"
              value={bpm}
              onChange={handleBpmInput}
              className="bpm-slider"
            />
            <input
              type="number"
              min="20"
              max="300"
              value={bpm}
              onChange={handleBpmInput}
              className="bpm-number"
            />
            <span className="bpm-unit">BPM</span>
          </div>
        )}
      </div>

      {/* Статус */}
      {isWaiting && (
        <div className="status-indicator waiting">
          ⏳ Ожидание ноты...
        </div>
      )}
    </div>
  );
}

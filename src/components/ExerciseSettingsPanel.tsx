import type { ExerciseSettings } from '../types/exercise';
import { midiToNoteName } from '../utils/noteHelpers';
import './ExerciseSettingsPanel.css';

interface ExerciseSettingsPanelProps {
  settings: ExerciseSettings;
  onChange: (settings: ExerciseSettings) => void;
}

export function ExerciseSettingsPanel({ settings, onChange }: ExerciseSettingsPanelProps) {
  const update = (patch: Partial<ExerciseSettings>) => {
    onChange({ ...settings, ...patch });
  };

  return (
    <div className="settings-panel">
      <h3>Settings</h3>

      {/* Количество нот */}
      <div className="setting-row">
        <label>Notes count:</label>
        <select
          value={settings.totalNotes}
          onChange={(e) => update({ totalNotes: Number(e.target.value) })}
        >
          <option value={5}>5</option>
          <option value={10}>10</option>
          <option value={15}>15</option>
          <option value={20}>20</option>
          <option value={30}>30</option>
        </select>
      </div>

      {/* Диапазон нот */}
      <div className="setting-row">
        <label>Range:</label>
        <div className="range-inputs">
          <select
            value={settings.minNote}
            onChange={(e) => update({ minNote: Number(e.target.value) })}
          >
            {[36, 48, 60].map(note => (
              <option key={note} value={note}>{midiToNoteName(note)}</option>
            ))}
          </select>
          <span>to</span>
          <select
            value={settings.maxNote}
            onChange={(e) => update({ maxNote: Number(e.target.value) })}
          >
            {[60, 72, 84].map(note => (
              <option key={note} value={note}>{midiToNoteName(note)}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Ключ */}
      <div className="setting-row">
        <label>Clef:</label>
        <select
          value={settings.clef}
          onChange={(e) => update({ clef: e.target.value as 'treble' | 'bass' | 'both' })}
        >
          <option value="both">Both</option>
          <option value="treble">Treble only</option>
          <option value="bass">Bass only</option>
        </select>
      </div>

      {/* Чёрные клавиши */}
      <div className="setting-row">
        <label>
          <input
            type="checkbox"
            checked={settings.includeBlackKeys}
            onChange={(e) => update({ includeBlackKeys: e.target.checked })}
          />
          Include black keys (sharps/flats)
        </label>
      </div>

      {/* Показывать названия нот */}
      <div className="setting-row">
        <label>
          <input
            type="checkbox"
            checked={settings.showNoteNames}
            onChange={(e) => update({ showNoteNames: e.target.checked })}
          />
          Show note names
        </label>
      </div>

      {/* Показывать подсказки при ошибке */}
      <div className="setting-row">
        <label>
          <input
            type="checkbox"
            checked={settings.showHints}
            onChange={(e) => update({ showHints: e.target.checked })}
          />
          Show hints on wrong answer
        </label>
      </div>

      {/* Длительность фидбека */}
      <div className="setting-row">
        <label>Feedback speed:</label>
        <select
          value={settings.feedbackDuration}
          onChange={(e) => update({ feedbackDuration: Number(e.target.value) })}
        >
          <option value={400}>Fast</option>
          <option value={800}>Normal</option>
          <option value={1500}>Slow</option>
        </select>
      </div>
    </div>
  );
}

import type { MidiPlayerSettings as Settings } from '../../types/midiPlayer';

interface MidiPlayerSettingsProps {
  settings: Settings;
  onChange: (settings: Settings) => void;
}

export function MidiPlayerSettings({ settings, onChange }: MidiPlayerSettingsProps) {
  const handleChange = <K extends keyof Settings>(key: K, value: Settings[K]) => {
    onChange({ ...settings, [key]: value });
  };

  return (
    <div className="midi-player-settings">
      <h3>Настройки</h3>

      {/* Wait Mode */}
      <div className="setting-group">
        <label className="setting-label">
          <input
            type="checkbox"
            checked={settings.waitMode}
            onChange={(e) => handleChange('waitMode', e.target.checked)}
          />
          <span>Wait Mode</span>
          <span className="setting-hint">Ждать правильные ноты</span>
        </label>
      </div>

      {/* Wait Timeout */}
      {settings.waitMode && (
        <div className="setting-group">
          <label className="setting-label">Таймаут ожидания:</label>
          <select
            value={settings.waitTimeout ?? 'null'}
            onChange={(e) => handleChange('waitTimeout', e.target.value === 'null' ? null : parseInt(e.target.value, 10))}
            className="setting-select"
          >
            <option value="null">Без ограничений</option>
            <option value="3000">3 секунды</option>
            <option value="5000">5 секунд</option>
            <option value="10000">10 секунд</option>
          </select>
        </div>
      )}

      {/* Metronome */}
      <div className="setting-group">
        <label className="setting-label">
          <input
            type="checkbox"
            checked={settings.metronomeEnabled}
            onChange={(e) => handleChange('metronomeEnabled', e.target.checked)}
          />
          <span>Метроном</span>
        </label>

        {settings.metronomeEnabled && (
          <div className="volume-slider">
            <span>Громкость:</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={settings.metronomeVolume}
              onChange={(e) => handleChange('metronomeVolume', parseFloat(e.target.value))}
            />
            <span>{Math.round(settings.metronomeVolume * 100)}%</span>
          </div>
        )}
      </div>

      {/* Count-in */}
      <div className="setting-group">
        <label className="setting-label">Отсчёт перед стартом:</label>
        <select
          value={settings.countInMeasures}
          onChange={(e) => handleChange('countInMeasures', parseInt(e.target.value, 10))}
          className="setting-select"
        >
          <option value={0}>Без отсчёта</option>
          <option value={1}>1 такт</option>
          <option value={2}>2 такта</option>
        </select>
      </div>

      {/* Show Hints */}
      <div className="setting-group">
        <label className="setting-label">
          <input
            type="checkbox"
            checked={settings.showHints}
            onChange={(e) => handleChange('showHints', e.target.checked)}
          />
          <span>Показывать подсказки</span>
          <span className="setting-hint">Названия нот</span>
        </label>
      </div>

      {/* Auto Play Notes */}
      <div className="setting-group">
        <label className="setting-label">
          <input
            type="checkbox"
            checked={settings.autoPlayNotes}
            onChange={(e) => handleChange('autoPlayNotes', e.target.checked)}
          />
          <span>Воспроизводить ноты</span>
          <span className="setting-hint">Звук при достижении ноты</span>
        </label>

        {settings.autoPlayNotes && (
          <div className="volume-slider">
            <span>Громкость:</span>
            <input
              type="range"
              min="0"
              max="1"
              step="0.1"
              value={settings.playbackVolume}
              onChange={(e) => handleChange('playbackVolume', parseFloat(e.target.value))}
            />
            <span>{Math.round(settings.playbackVolume * 100)}%</span>
          </div>
        )}
      </div>
    </div>
  );
}

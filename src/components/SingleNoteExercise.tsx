import { useState, useEffect, useCallback, useRef } from 'react';
import { SheetMusic } from './SheetMusic';
import { ExerciseSettingsPanel } from './ExerciseSettingsPanel';
import { generateRandomNote, isBlackKey, midiToNoteName, getClefForNote } from '../utils/noteHelpers';
import type { ExerciseSettings, ExerciseResult, NoteResponse } from '../types/exercise';
import type { MidiNote } from '../types/midi';
import './SingleNoteExercise.css';

interface SingleNoteExerciseProps {
  initialSettings: ExerciseSettings;
  lastNote: MidiNote | null;
  onComplete: (result: ExerciseResult) => void;
  onExit: () => void;
}

type ExerciseState = 'settings' | 'playing' | 'feedback' | 'complete';

export function SingleNoteExercise({ initialSettings, lastNote, onComplete, onExit }: SingleNoteExerciseProps) {
  const [state, setState] = useState<ExerciseState>('settings');
  const [settings, setSettings] = useState<ExerciseSettings>(initialSettings);
  const [currentNote, setCurrentNote] = useState<number | null>(null);
  const [playedNote, setPlayedNote] = useState<number | null>(null);
  const [noteStartTime, setNoteStartTime] = useState<number>(0);
  const [responses, setResponses] = useState<NoteResponse[]>([]);
  const [feedbackType, setFeedbackType] = useState<'correct' | 'wrong' | null>(null);
  const [currentNoteIndex, setCurrentNoteIndex] = useState(0);

  // Ref для отслеживания обработанной ноты
  const processedNoteRef = useRef<number | null>(null);

  // Генерация следующей ноты с учётом настроек ключа
  const generateNext = useCallback(() => {
    let note: number;
    let attempts = 0;
    const maxAttempts = 100;

    do {
      note = generateRandomNote(settings.minNote, settings.maxNote);
      attempts++;

      // Проверяем чёрные клавиши
      if (!settings.includeBlackKeys && isBlackKey(note)) continue;

      // Проверяем ключ
      const clef = getClefForNote(note);
      if (settings.clef === 'treble' && clef !== 'treble') continue;
      if (settings.clef === 'bass' && clef !== 'bass') continue;

      break;
    } while (attempts < maxAttempts);

    setCurrentNote(note);
    setPlayedNote(null);
    setNoteStartTime(Date.now());
    setFeedbackType(null);
    processedNoteRef.current = null;
  }, [settings]);

  // Начало упражнения
  const startExercise = () => {
    setResponses([]);
    setCurrentNoteIndex(0);
    setState('playing');
    generateNext();
  };

  // Обработка нажатия клавиши
  useEffect(() => {
    if (state !== 'playing' || !lastNote || currentNote === null) return;

    // Предотвращаем двойную обработку одной и той же ноты
    if (processedNoteRef.current === lastNote.timestamp) return;
    processedNoteRef.current = lastNote.timestamp;

    const responseTime = Date.now() - noteStartTime;
    const isCorrect = lastNote.note === currentNote;

    const response: NoteResponse = {
      expectedNote: currentNote,
      playedNote: lastNote.note,
      isCorrect,
      responseTime,
      timestamp: Date.now(),
    };

    setResponses(prev => [...prev, response]);
    setPlayedNote(lastNote.note);
    setFeedbackType(isCorrect ? 'correct' : 'wrong');
    setState('feedback');

    const newIndex = currentNoteIndex + 1;

    // Показываем фидбек, затем следующая нота или завершение
    setTimeout(() => {
      if (newIndex >= settings.totalNotes) {
        // Упражнение завершено
        const allResponses = [...responses, response];
        const correct = allResponses.filter(r => r.isCorrect).length;
        const result: ExerciseResult = {
          correct,
          wrong: allResponses.length - correct,
          total: allResponses.length,
          accuracy: Math.round((correct / allResponses.length) * 100),
          averageResponseTime: Math.round(
            allResponses.reduce((sum, r) => sum + r.responseTime, 0) / allResponses.length
          ),
          responses: allResponses,
        };
        setState('complete');
        onComplete(result);
      } else {
        setCurrentNoteIndex(newIndex);
        setState('playing');
        generateNext();
      }
    }, settings.feedbackDuration);
  }, [lastNote]);

  // Подсветка нот на стане
  const highlightedNotes = new Map<number, 'correct' | 'wrong' | 'active'>();

  if (state === 'playing' && currentNote !== null) {
    highlightedNotes.set(currentNote, 'active');
  }

  if (state === 'feedback' && currentNote !== null) {
    if (feedbackType === 'correct') {
      highlightedNotes.set(currentNote, 'correct');
    } else if (feedbackType === 'wrong') {
      highlightedNotes.set(currentNote, 'wrong');
      if (playedNote !== null && settings.showHints) {
        // Показываем что было сыграно
      }
    }
  }

  // Какие ноты показывать на стане
  const notesToShow: number[] = [];
  if (currentNote !== null) {
    notesToShow.push(currentNote);
  }
  // При ошибке показываем обе ноты если включены подсказки
  if (state === 'feedback' && feedbackType === 'wrong' && playedNote !== null && settings.showHints) {
    if (!notesToShow.includes(playedNote)) {
      notesToShow.push(playedNote);
    }
    highlightedNotes.set(playedNote, 'wrong');
  }

  return (
    <div className="single-note-exercise">
      <div className="exercise-header">
        <h2>Single Note Exercise</h2>
        <button className="exit-btn" onClick={onExit}>Exit</button>
      </div>

      {/* Настройки */}
      {state === 'settings' && (
        <div className="exercise-setup">
          <ExerciseSettingsPanel settings={settings} onChange={setSettings} />
          <button className="start-btn" onClick={startExercise}>Start Exercise</button>
        </div>
      )}

      {/* Игра */}
      {(state === 'playing' || state === 'feedback') && currentNote !== null && (
        <div className="exercise-playing">
          {/* Прогресс */}
          <div className="progress-bar">
            <div
              className="progress-fill"
              style={{ width: `${(currentNoteIndex / settings.totalNotes) * 100}%` }}
            />
          </div>
          <div className="progress-text">
            {currentNoteIndex + 1} / {settings.totalNotes}
          </div>

          {/* Нотный стан */}
          <div className="staff-container">
            <SheetMusic
              notes={notesToShow}
              highlightedNotes={highlightedNotes}
              width={450}
            />

            {/* Название ноты (если включено) */}
            {settings.showNoteNames && state === 'playing' && (
              <div className="note-name-hint">
                {midiToNoteName(currentNote)}
              </div>
            )}
          </div>

          {/* Фидбек */}
          {state === 'feedback' && (
            <div className={`feedback-panel ${feedbackType}`}>
              {feedbackType === 'correct' ? (
                <div className="feedback-content">
                  <span className="feedback-icon">✓</span>
                  <span className="feedback-text">Correct!</span>
                </div>
              ) : (
                <div className="feedback-content">
                  <span className="feedback-icon">✗</span>
                  <div className="feedback-details">
                    <span className="feedback-text">Wrong!</span>
                    {settings.showHints && playedNote !== null && (
                      <span className="feedback-hint">
                        Expected: <strong>{midiToNoteName(currentNote)}</strong>,
                        played: <strong>{midiToNoteName(playedNote)}</strong>
                      </span>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Инструкция */}
          {state === 'playing' && (
            <p className="instruction">Play the note shown on the staff</p>
          )}

          {/* Текущая статистика */}
          <div className="current-stats">
            <span className="stat correct">✓ {responses.filter(r => r.isCorrect).length}</span>
            <span className="stat wrong">✗ {responses.filter(r => !r.isCorrect).length}</span>
          </div>
        </div>
      )}

      {/* Завершение */}
      {state === 'complete' && (
        <div className="exercise-complete">
          <h3>Exercise Complete!</h3>
          <button className="start-btn" onClick={() => setState('settings')}>
            New Exercise
          </button>
        </div>
      )}
    </div>
  );
}

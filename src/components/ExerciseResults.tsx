import type { ExerciseResult } from '../types/exercise';
import { midiToNoteName } from '../utils/noteHelpers';
import './ExerciseResults.css';

interface ExerciseResultsProps {
  result: ExerciseResult;
  onClose: () => void;
}

export function ExerciseResults({ result, onClose }: ExerciseResultsProps) {
  const getGrade = (accuracy: number): { letter: string; color: string } => {
    if (accuracy >= 90) return { letter: 'A', color: '#4CAF50' };
    if (accuracy >= 80) return { letter: 'B', color: '#8BC34A' };
    if (accuracy >= 70) return { letter: 'C', color: '#FFC107' };
    if (accuracy >= 60) return { letter: 'D', color: '#FF9800' };
    return { letter: 'F', color: '#f44336' };
  };

  const grade = getGrade(result.accuracy);

  return (
    <div className="exercise-results">
      <h2>Results</h2>

      <div className="grade" style={{ backgroundColor: grade.color }}>
        {grade.letter}
      </div>

      <div className="stats">
        <div className="stat">
          <span className="stat-value">{result.accuracy}%</span>
          <span className="stat-label">Accuracy</span>
        </div>
        <div className="stat">
          <span className="stat-value">{result.correct}/{result.total}</span>
          <span className="stat-label">Correct</span>
        </div>
        <div className="stat">
          <span className="stat-value">{result.averageResponseTime}ms</span>
          <span className="stat-label">Avg. Time</span>
        </div>
      </div>

      <div className="responses-list">
        <h3>Details</h3>
        {result.responses.map((response, index) => (
          <div
            key={index}
            className={`response-item ${response.isCorrect ? 'correct' : 'wrong'}`}
          >
            <span className="response-number">#{index + 1}</span>
            <span className="response-expected">
              Expected: {midiToNoteName(response.expectedNote)}
            </span>
            <span className="response-played">
              Played: {midiToNoteName(response.playedNote)}
            </span>
            <span className="response-time">{response.responseTime}ms</span>
            <span className="response-status">
              {response.isCorrect ? '✓' : '✗'}
            </span>
          </div>
        ))}
      </div>

      <button className="close-btn" onClick={onClose}>Close</button>
    </div>
  );
}

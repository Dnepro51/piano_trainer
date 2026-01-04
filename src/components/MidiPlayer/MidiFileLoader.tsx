import { useCallback, useRef, useState } from 'react';

interface MidiFileLoaderProps {
  onFileLoad: (file: File) => void;
  isLoading: boolean;
  error: string | null;
}

export function MidiFileLoader({ onFileLoad, isLoading, error }: MidiFileLoaderProps) {
  const [isDragging, setIsDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback((file: File) => {
    if (file.name.toLowerCase().endsWith('.mid') || file.name.toLowerCase().endsWith('.midi')) {
      onFileLoad(file);
    }
  }, [onFileLoad]);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    const file = e.dataTransfer.files[0];
    if (file) {
      handleFile(file);
    }
  }, [handleFile]);

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFile(file);
    }
  }, [handleFile]);

  const handleClick = useCallback(() => {
    inputRef.current?.click();
  }, []);

  return (
    <div
      className={`midi-file-loader ${isDragging ? 'dragging' : ''} ${isLoading ? 'loading' : ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={handleClick}
    >
      <input
        ref={inputRef}
        type="file"
        accept=".mid,.midi"
        onChange={handleInputChange}
        style={{ display: 'none' }}
      />

      {isLoading ? (
        <div className="loader-content">
          <div className="spinner" />
          <p>Загрузка...</p>
        </div>
      ) : (
        <div className="loader-content">
          <div className="icon">🎹</div>
          <p>Перетащите MIDI файл сюда</p>
          <p className="hint">или нажмите для выбора</p>
        </div>
      )}

      {error && (
        <div className="error-message">
          {error}
        </div>
      )}
    </div>
  );
}

import { useState, useEffect, useCallback, useRef } from 'react';
import { WebMidi } from 'webmidi';
import type { Input } from 'webmidi';
import type { MidiNote, MidiDevice, MidiState } from '../types/midi';

type NoteCallback = (note: MidiNote) => void;
type NoteOffCallback = (noteNumber: number) => void;

export function useMidi() {
  const [state, setState] = useState<MidiState>({
    enabled: false,
    devices: [],
    selectedDevice: null,
    activeNotes: [],
    lastNote: null,
    error: null,
  });

  const [currentInput, setCurrentInput] = useState<Input | null>(null);

  // Callbacks для внешних подписчиков
  const onNoteOnRef = useRef<NoteCallback | null>(null);
  const onNoteOffRef = useRef<NoteOffCallback | null>(null);

  // Инициализация WebMidi
  useEffect(() => {
    WebMidi.enable()
      .then(() => {
        console.log('WebMidi enabled!');

        const devices: MidiDevice[] = WebMidi.inputs.map(input => ({
          id: input.id,
          name: input.name,
          manufacturer: input.manufacturer,
        }));

        setState(prev => ({
          ...prev,
          enabled: true,
          devices,
          error: null,
        }));

        // Автоматически выбираем первое устройство
        if (devices.length > 0) {
          selectDevice(devices[0].id);
        }
      })
      .catch(err => {
        console.error('WebMidi error:', err);
        setState(prev => ({
          ...prev,
          enabled: false,
          error: err.message || 'Failed to enable MIDI',
        }));
      });

    return () => {
      if (WebMidi.enabled) {
        WebMidi.disable();
      }
    };
  }, []);

  // Выбор MIDI-устройства
  const selectDevice = useCallback((deviceId: string) => {
    // Отключаем предыдущее устройство
    if (currentInput) {
      currentInput.removeListener();
    }

    const input = WebMidi.getInputById(deviceId);
    if (!input) {
      setState(prev => ({
        ...prev,
        error: `Device not found: ${deviceId}`,
      }));
      return;
    }

    // Обработка нажатия клавиши
    input.addListener('noteon', (e) => {
      const midiNote: MidiNote = {
        note: e.note.number,
        name: e.note.identifier,
        velocity: e.note.attack,
        timestamp: Date.now(),
      };

      setState(prev => ({
        ...prev,
        activeNotes: [...prev.activeNotes, midiNote],
        lastNote: midiNote,
      }));

      // Вызываем callback
      if (onNoteOnRef.current) {
        onNoteOnRef.current(midiNote);
      }

      console.log('Note ON:', midiNote.name, midiNote.note);
    });

    // Обработка отпускания клавиши
    input.addListener('noteoff', (e) => {
      setState(prev => ({
        ...prev,
        activeNotes: prev.activeNotes.filter(n => n.note !== e.note.number),
      }));

      // Вызываем callback
      if (onNoteOffRef.current) {
        onNoteOffRef.current(e.note.number);
      }

      console.log('Note OFF:', e.note.identifier);
    });

    setCurrentInput(input);

    const device: MidiDevice = {
      id: input.id,
      name: input.name,
      manufacturer: input.manufacturer,
    };

    setState(prev => ({
      ...prev,
      selectedDevice: device,
      error: null,
    }));

    console.log('Selected MIDI device:', input.name);
  }, [currentInput]);

  // Очистка активных нот
  const clearActiveNotes = useCallback(() => {
    setState(prev => ({
      ...prev,
      activeNotes: [],
    }));
  }, []);

  // Установка callback для note on
  const setOnNoteOn = useCallback((callback: NoteCallback | null) => {
    onNoteOnRef.current = callback;
  }, []);

  // Установка callback для note off
  const setOnNoteOff = useCallback((callback: NoteOffCallback | null) => {
    onNoteOffRef.current = callback;
  }, []);

  return {
    ...state,
    selectDevice,
    clearActiveNotes,
    setOnNoteOn,
    setOnNoteOff,
  };
}

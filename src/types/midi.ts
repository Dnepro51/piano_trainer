export interface MidiNote {
  note: number;        // MIDI номер (60 = C4)
  name: string;        // Название ("C4", "D#5")
  velocity: number;    // Сила нажатия (0-127)
  timestamp: number;   // Время события
}

export interface MidiDevice {
  id: string;
  name: string;
  manufacturer: string;
}

export interface MidiState {
  enabled: boolean;
  devices: MidiDevice[];
  selectedDevice: MidiDevice | null;
  activeNotes: MidiNote[];
  lastNote: MidiNote | null;
  error: string | null;
}

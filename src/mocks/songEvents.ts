import type {
  CueEvent,
  MarkerEvent,
  MidiButtonEvent,
  SongEvent,
  TempoChangeEvent,
  TextEvent,
  TimeSignatureChangeEvent,
} from '../types';

export const createCueEvent = (overrides: Partial<CueEvent> = {}): CueEvent => ({
  beat: 1,
  id: 'cue-1',
  measure: 1,
  text: 'Verse',
  type: 'cue',
  ...overrides,
});

export const createMarkerEvent = (overrides: Partial<MarkerEvent> = {}): MarkerEvent => ({
  beat: 1,
  id: 'marker-1',
  measure: 1,
  text: 'Verse 1',
  type: 'marker',
  ...overrides,
});

export const createMidiButtonEvent = (
  overrides: Partial<MidiButtonEvent> = {},
): MidiButtonEvent => ({
  beat: 1,
  id: 'midi-button-1',
  measure: 1,
  midiEventId: '1',
  type: 'midiButton',
  ...overrides,
});

export const createTempoChangeEvent = (
  overrides: Partial<TempoChangeEvent> = {},
): TempoChangeEvent => ({
  beat: 1,
  bpm: 100,
  id: 'tempo-change-1',
  measure: 3,
  type: 'tempoChange',
  ...overrides,
});

export const createTextEvent = (overrides: Partial<TextEvent> = {}): TextEvent => ({
  beat: 1,
  id: 'text-1',
  measure: 1,
  text: "I'm outta love\nset me free",
  type: 'text',
  ...overrides,
});

export const createTimeSignatureChangeEvent = (
  overrides: Partial<TimeSignatureChangeEvent> = {},
): TimeSignatureChangeEvent => ({
  beat: 1,
  id: 'time-signature-change-1',
  measure: 5,
  timeSignature: '3/4',
  type: 'timeSignatureChange',
  ...overrides,
});

export const createSongEvents = (): SongEvent[] => [
  createCueEvent(),
  createMidiButtonEvent(),
  createTempoChangeEvent(),
  createCueEvent({ beat: 3, id: 'cue-2', measure: 4, text: 'Chorus' }),
  createTimeSignatureChangeEvent(),
];

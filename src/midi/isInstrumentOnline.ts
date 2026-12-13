import type { Instrument } from '../types';

type MidiDeviceLike = { id: string };

// Important: Input and output are swapped because the instrument's MIDI In is a WebMIDI output
// and the instrument's MIDI Out is a WebMIDI input.
export const isInstrumentOnline = (
  instrument: Pick<Instrument, 'midiInId' | 'midiOutId'>,
  inputs: MidiDeviceLike[],
  outputs: MidiDeviceLike[],
) =>
  outputs.some((device) => device.id === instrument.midiInId) &&
  (!instrument.midiOutId || inputs.some((device) => device.id === instrument.midiOutId));

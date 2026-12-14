import { eventTypeInfo } from '../songs/form/events/eventTypeInfo';
import type { SongEvent } from '../types';

// Events without text fall back to a description of what they do
export const getEventLabel = (event: SongEvent, midiEventLabels: Map<string, string>): string => {
  switch (event.type) {
    case 'cue':
    case 'marker':
    case 'text':
      return event.text;
    case 'midiButton':
      return midiEventLabels.get(event.midiEventId) ?? eventTypeInfo.midiButton.label;
    case 'tempoChange':
      return `${eventTypeInfo.tempoChange.label} ${event.bpm} BPM`;
    case 'timeSignatureChange':
      return `${eventTypeInfo.timeSignatureChange.label} ${event.timeSignature}`;
  }
};

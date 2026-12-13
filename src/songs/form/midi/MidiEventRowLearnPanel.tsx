import type { FC } from 'react';

import type { MidiLearnCandidate } from '../../../midi/useMidiLearn';
import { Button } from '../../../ui/Button';

type MidiEventRowLearnPanelProps = {
  candidates: MidiLearnCandidate[];
  getInstrumentName: (deviceId: string) => string | undefined;
  onCancel: () => void;
  onSelect: (candidate: MidiLearnCandidate) => void;
  status: 'choosing' | 'listening';
};

const getMidiLearnCandidateLabel = (candidate: MidiLearnCandidate, instrumentName?: string) => {
  const action =
    candidate.type === 'programChange'
      ? `Program Change ${candidate.programChange}`
      : `CC ${candidate.controller} = ${candidate.value}`;

  return instrumentName ? `${instrumentName}: ${action}` : action;
};

export const MidiEventRowLearnPanel: FC<MidiEventRowLearnPanelProps> = ({
  candidates,
  getInstrumentName,
  onCancel,
  onSelect,
  status,
}) => (
  <div
    aria-live="polite"
    className="space-y-2 rounded-lg border border-brand-400/30 bg-brand-400/10 p-3 text-sm text-slate-200"
    role="status"
  >
    {status === 'listening' ? (
      <p>Press a button on an instrument…</p>
    ) : (
      <>
        <p>Multiple events received. Pick the one to use:</p>
        <div className="flex flex-wrap gap-2">
          {candidates.map((candidate) => {
            const label = getMidiLearnCandidateLabel(
              candidate,
              getInstrumentName(candidate.deviceId),
            );

            return (
              <Button
                key={label}
                onClick={() => onSelect(candidate)}
                type="button"
                variant="outlined"
              >
                {label}
              </Button>
            );
          })}
        </div>
      </>
    )}
    <Button onClick={onCancel} type="button" variant="text">
      Cancel
    </Button>
  </div>
);

import type { FC } from 'react';

import type { MidiLearnCandidate } from '../../../midi/useMidiLearn';
import { Button } from '../../../ui/Button';

type MidiEventRowLearnPanelProps = {
  candidates: MidiLearnCandidate[];
  instrumentName: string;
  onCancel: () => void;
  onSelect: (candidate: MidiLearnCandidate) => void;
  status: 'choosing' | 'listening';
};

const getMidiLearnCandidateLabel = (candidate: MidiLearnCandidate) =>
  candidate.type === 'programChange'
    ? `Program Change ${candidate.programChange}`
    : `CC ${candidate.controller} = ${candidate.value}`;

export const MidiEventRowLearnPanel: FC<MidiEventRowLearnPanelProps> = ({
  candidates,
  instrumentName,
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
      <p>Press a button on {instrumentName}…</p>
    ) : (
      <>
        <p>Multiple events received. Pick the one to use:</p>
        <div className="flex flex-wrap gap-2">
          {candidates.map((candidate) => (
            <Button
              key={getMidiLearnCandidateLabel(candidate)}
              onClick={() => onSelect(candidate)}
              type="button"
              variant="outlined"
            >
              {getMidiLearnCandidateLabel(candidate)}
            </Button>
          ))}
        </div>
      </>
    )}
    <Button onClick={onCancel} type="button" variant="text">
      Cancel
    </Button>
  </div>
);

import type { FC } from 'react';

import type { EventPatch } from '../../../song-events/editEvents';
import type { TempoChangeEvent } from '../../../types';
import { Checkbox } from '../../../ui/Checkbox';
import { InputField } from '../../../ui/form/InputField';
import { applyOnEnter, readClampedInteger } from './numberInput';

const MIN_BPM = 1;
const MAX_BPM = 300;

type TempoFieldsProps = {
  event: TempoChangeEvent;
  onChange: (patch: EventPatch) => void;
};

export const TempoFields: FC<TempoFieldsProps> = ({ event, onChange }) => (
  <div className="flex flex-col gap-2">
    <InputField
      className="max-w-32"
      defaultValue={event.bpm}
      helperText="BPM from this measure on."
      hideLabel
      label="Tempo (BPM)"
      max={MAX_BPM}
      min={MIN_BPM}
      onBlur={(blurEvent) => {
        const bpm = readClampedInteger(blurEvent, {
          fallback: event.bpm,
          max: MAX_BPM,
          min: MIN_BPM,
        });
        if (bpm !== event.bpm) {
          onChange({ bpm });
        }
      }}
      onKeyDown={applyOnEnter}
      size="small"
      type="number"
    />
    <Checkbox
      checked={event.countIn ?? true}
      label="Count-in"
      onChange={(changeEvent) => onChange({ countIn: changeEvent.target.checked })}
      title="Speak a one measure count-in before the tempo change"
    />
  </div>
);

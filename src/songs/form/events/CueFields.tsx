import type { FC } from 'react';

import type { EventPatch } from '../../../song-events/editEvents';
import type { CueEvent } from '../../../types';
import { Checkbox } from '../../../ui/Checkbox';
import { InputField } from '../../../ui/form/InputField';

type CueFieldsProps = {
  event: CueEvent;
  onChange: (patch: EventPatch) => void;
};

export const CueFields: FC<CueFieldsProps> = ({ event, onChange }) => {
  const isOnFirstBeat = event.measure === 1 && event.beat === 1;

  return (
    <div className="flex flex-col gap-2">
      <InputField
        hideLabel
        label="Cue text"
        onChange={(changeEvent) => onChange({ text: changeEvent.target.value })}
        placeholder="Text to speak"
        size="small"
        value={event.text}
      />
      <Checkbox
        checked={!isOnFirstBeat && (event.preCount ?? false)}
        disabled={isOnFirstBeat}
        label="Pre count"
        onChange={(changeEvent) => onChange({ preCount: changeEvent.target.checked })}
        title={
          isOnFirstBeat
            ? 'A cue on the first beat is spoken before the pre count of the song'
            : undefined
        }
      />
    </div>
  );
};

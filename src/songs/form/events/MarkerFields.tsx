import type { FC } from 'react';

import type { EventPatch } from '../../../song-events/editEvents';
import type { MarkerEvent } from '../../../types';
import { InputField } from '../../../ui/form/InputField';

type MarkerFieldsProps = {
  event: MarkerEvent;
  onChange: (patch: EventPatch) => void;
};

export const MarkerFields: FC<MarkerFieldsProps> = ({ event, onChange }) => (
  <InputField
    hideLabel
    label="Marker label"
    onChange={(changeEvent) => onChange({ text: changeEvent.target.value })}
    placeholder="Label, like Verse 1 or Chorus"
    size="small"
    value={event.text}
  />
);

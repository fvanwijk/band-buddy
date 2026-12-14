import type { FC } from 'react';

import type { EventPatch } from '../../../song-events/editEvents';
import type { TextEvent } from '../../../types';
import { InputField } from '../../../ui/form/InputField';

type TextFieldsProps = {
  event: TextEvent;
  onChange: (patch: EventPatch) => void;
};

export const TextFields: FC<TextFieldsProps> = ({ event, onChange }) => (
  <InputField
    hideLabel
    label="Text"
    onChange={(changeEvent) => onChange({ text: changeEvent.target.value })}
    placeholder="Text to show in the timeline, like lyrics"
    rows={4}
    size="small"
    value={event.text}
  />
);

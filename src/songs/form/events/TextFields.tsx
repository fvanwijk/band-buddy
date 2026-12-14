import type { FC } from 'react';

import type { EventPatch } from '../../../song-events/editEvents';
import type { TextEvent } from '../../../types';
import { Checkbox } from '../../../ui/Checkbox';
import { InputField } from '../../../ui/form/InputField';
import { cn } from '../../../utils/cn';

type TextFieldsProps = {
  event: TextEvent;
  onChange: (patch: EventPatch) => void;
};

export const TextFields: FC<TextFieldsProps> = ({ event, onChange }) => (
  <div className="flex flex-col gap-2">
    <InputField
      className={cn(event.isLyrics && 'font-mono text-sm')}
      hideLabel
      label="Text"
      onChange={(changeEvent) => onChange({ text: changeEvent.target.value })}
      placeholder="Text to show in the timeline, like lyrics"
      rows={4}
      size="small"
      value={event.text}
    />
    <Checkbox
      checked={event.isLyrics ?? false}
      label="Render as lyrics"
      onChange={(changeEvent) => onChange({ isLyrics: changeEvent.target.checked })}
      title="Monospaced, with the chords highlighted"
    />
  </div>
);

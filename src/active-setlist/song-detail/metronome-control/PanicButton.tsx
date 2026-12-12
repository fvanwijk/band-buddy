import { IconAlertTriangle } from '@tabler/icons-react';
import type { FC } from 'react';

import { Button } from '../../../ui/Button';

export type PanicButtonProps = {
  isPanicked: boolean;
  onPanic: () => void;
};

export const PanicButton: FC<PanicButtonProps> = ({ isPanicked, onPanic }) => (
  <Button
    aria-pressed={isPanicked}
    className="h-12 w-12 shrink-0 p-0 select-none"
    color="danger"
    isIcon
    onClick={onPanic}
    title={
      isPanicked
        ? 'Panic mode, events are off until the metronome stops'
        : 'Panic: keep only the metronome and turn off all events'
    }
    type="button"
    variant={isPanicked ? 'filled' : 'outlined'}
  >
    <IconAlertTriangle className="h-6 w-6" />
  </Button>
);

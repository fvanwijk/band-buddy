import { IconAlertTriangle } from '@tabler/icons-react';
import type { FC } from 'react';

import { Button } from '../../../ui/Button';
import { cn } from '../../../utils/cn';

export type PanicButtonProps = {
  isPanicked: boolean;
  onPanic: () => void;
};

export const PanicButton: FC<PanicButtonProps> = ({ isPanicked, onPanic }) => (
  <Button
    aria-pressed={isPanicked}
    className={cn(
      'h-10 w-10 shrink-0 p-0 select-none sm:h-12 sm:w-12',
      // The outlined variant is see-through, which makes it hard to see above lyrics
      !isPanicked && 'bg-red-950 hover:bg-red-900',
    )}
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

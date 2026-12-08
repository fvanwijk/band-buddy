import * as Tooltip from '@radix-ui/react-tooltip';
import { IconBolt } from '@tabler/icons-react';
import type { FC } from 'react';

const LABEL = 'Sent when this song is selected';

export const MidiSongChangeIndicator: FC = () => (
  <Tooltip.Provider delayDuration={100}>
    <Tooltip.Root>
      <Tooltip.Trigger asChild>
        <span
          aria-label={LABEL}
          className="flex h-4 w-4 items-center justify-center rounded-full text-brand-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-400"
          role="img"
          tabIndex={0}
        >
          <IconBolt className="h-4 w-4" />
        </span>
      </Tooltip.Trigger>
      <Tooltip.Portal>
        <Tooltip.Content
          className="z-50 rounded bg-slate-400 px-2 py-1 text-xs font-normal tracking-normal text-slate-900 normal-case shadow-lg"
          side="bottom"
          sideOffset={4}
        >
          {LABEL}
        </Tooltip.Content>
      </Tooltip.Portal>
    </Tooltip.Root>
  </Tooltip.Provider>
);

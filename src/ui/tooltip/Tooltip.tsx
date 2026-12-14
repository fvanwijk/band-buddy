import * as RadixTooltip from '@radix-ui/react-tooltip';
import type { FC, ReactNode } from 'react';

import { cn } from '../../utils/cn';

export type TooltipProps = {
  children: ReactNode;
  className?: string;
  content: ReactNode;
  /** Milliseconds to hover before the tooltip shows */
  delayDuration?: number;
  side?: 'bottom' | 'left' | 'right' | 'top';
};

// Radix doesn't open tooltips on touch hover, so they only show with a mouse or the keyboard
export const Tooltip: FC<TooltipProps> = ({
  children,
  className,
  content,
  delayDuration = 200,
  side = 'top',
}) => (
  <RadixTooltip.Provider delayDuration={delayDuration}>
    <RadixTooltip.Root>
      <RadixTooltip.Trigger asChild>{children}</RadixTooltip.Trigger>
      <RadixTooltip.Portal>
        <RadixTooltip.Content
          className={cn(
            'z-50 max-w-xs rounded border border-slate-700 bg-slate-900 px-2 py-1 text-xs font-normal tracking-normal text-slate-100 normal-case shadow-lg',
            className,
          )}
          side={side}
          sideOffset={4}
        >
          {content}
        </RadixTooltip.Content>
      </RadixTooltip.Portal>
    </RadixTooltip.Root>
  </RadixTooltip.Provider>
);

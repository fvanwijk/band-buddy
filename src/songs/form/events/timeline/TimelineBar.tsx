import type { FC } from 'react';

import { cn } from '../../../../utils/cn';

/** A filled part of a measure, as fractions of the measure's width */
export type TimelineBarData = {
  className: string;
  label: string;
  left: number;
  width: number;
};

export const TimelineBar: FC<TimelineBarData> = ({ className, label, left, width }) => (
  <div
    aria-label={label}
    className={cn('absolute inset-y-0 rounded', className)}
    role="img"
    style={{ left: `${left * 100}%`, width: `${width * 100}%` }}
    title={label}
  />
);

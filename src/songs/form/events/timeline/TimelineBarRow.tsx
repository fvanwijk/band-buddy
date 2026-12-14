import type { FC } from 'react';

import { TimelineBar } from './TimelineBar';
import type { TimelineBarData } from './TimelineBar';

type TimelineBarRowProps = {
  bars: TimelineBarData[];
};

export const TimelineBarRow: FC<TimelineBarRowProps> = ({ bars }) => (
  <div className="relative h-1.5 rounded bg-slate-800/60">
    {bars.map((bar) => (
      <TimelineBar key={`${bar.label}-${bar.left}`} {...bar} />
    ))}
  </div>
);

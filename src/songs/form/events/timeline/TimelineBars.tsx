import type { FC } from 'react';

import type { TimelineBarData } from './TimelineBar';
import { TimelineBarRow } from './TimelineBarRow';

type TimelineBarsProps = {
  /** Rows of bars that don't overlap, an empty strip is shown without bars */
  rows: TimelineBarData[][];
};

export const TimelineBars: FC<TimelineBarsProps> = ({ rows }) => (
  <div className="flex flex-col gap-0.5">
    {(rows.length ? rows : [[]]).map((bars, index) => (
      <TimelineBarRow bars={bars} key={index} />
    ))}
  </div>
);

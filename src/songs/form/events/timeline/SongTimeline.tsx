import { IconPlus } from '@tabler/icons-react';
import type { FC } from 'react';
import { useMemo, useState } from 'react';

import { useGetCueOffsetBeats } from '../../../../api/useSettings';
import type { EventPosition } from '../../../../song-events/editEvents';
import { compareSongEvents } from '../../../../song-events/groupEventsByPosition';
import { buildSongMap, findSegmentByMeasure } from '../../../../song-events/songMap';
import {
  getCountInBars,
  getCueBars,
  getTimelineMeasureCount,
  MEASURES_PER_ROW,
  packBarsIntoRows,
} from '../../../../song-events/timelineLayout';
import type { SongEventIssue } from '../../../../song-events/validateSongEvents';
import type { SongEvent } from '../../../../types';
import { Button } from '../../../../ui/Button';
import type { TimelineBarData } from './TimelineBar';
import { TimelineMeasure } from './TimelineMeasure';

type SongTimelineProps = {
  bpm?: number;
  /** Overrides the global cue offset */
  cueOffsetBeats?: number;
  estimatedMeasures?: number | null;
  events: SongEvent[];
  getEventLabel: (event: SongEvent) => string;
  issuesByEventId: Map<string, SongEventIssue[]>;
  onDropEvent: (eventId: string, position: EventPosition) => void;
  onSelect: (position: EventPosition) => void;
  selected: EventPosition | null;
  timeSignature?: string;
};

export const SongTimeline: FC<SongTimelineProps> = ({
  bpm,
  cueOffsetBeats: songCueOffsetBeats,
  estimatedMeasures,
  events,
  getEventLabel,
  issuesByEventId,
  onDropEvent,
  onSelect,
  selected,
  timeSignature,
}) => {
  const [extraRows, setExtraRows] = useState(0);
  const [dragging, setDragging] = useState<SongEvent | null>(null);

  // Without a tempo the structure is the same, only the count-ins can't be placed
  const map = useMemo(
    () => buildSongMap({ bpm: bpm || 120, events, timeSignature }),
    [bpm, events, timeSignature],
  );
  const globalCueOffsetBeats = useGetCueOffsetBeats();
  const cueOffsetBeats = songCueOffsetBeats ?? globalCueOffsetBeats;
  const barsByMeasure = useMemo(() => {
    const bars = [
      ...(bpm ? getCountInBars(map) : []).map(({ bpm: countInBpm, ...bar }) => ({
        ...bar,
        className: 'bg-amber-400/50',
        label: `Count-in at ${countInBpm} BPM`,
      })),
      ...getCueBars(map, events, cueOffsetBeats).map(({ preCount, text, ...bar }) => ({
        ...bar,
        // Hatched when only the cue is spoken earlier, solid when it is counted in as well
        className: preCount
          ? 'bg-sky-400/50'
          : 'bg-[repeating-linear-gradient(135deg,var(--color-sky-400)_0_2px,transparent_2px_5px)] opacity-60',
        label: preCount ? `Count-in for cue "${text}"` : `Cue "${text}" is spoken earlier`,
      })),
    ];
    const grouped = new Map<number, TimelineBarData[]>();
    for (const { measure, ...bar } of bars) {
      grouped.set(measure, [...(grouped.get(measure) ?? []), bar]);
    }
    return new Map([...grouped].map(([measure, items]) => [measure, packBarsIntoRows(items)]));
  }, [bpm, cueOffsetBeats, events, map]);
  const eventsByMeasure = useMemo(() => {
    const byMeasure = new Map<number, SongEvent[]>();
    for (const event of events.toSorted(compareSongEvents)) {
      byMeasure.set(event.measure, [...(byMeasure.get(event.measure) ?? []), event]);
    }
    return byMeasure;
  }, [events]);

  const measureCount = getTimelineMeasureCount({ estimatedMeasures, events, extraRows });
  const ownTempo = [bpm ? `${bpm} BPM` : undefined, timeSignature || '4/4']
    .filter(Boolean)
    .join(' · ');

  return (
    <div className="flex flex-col gap-2">
      {Array.from({ length: measureCount / MEASURES_PER_ROW }, (_, row) => (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4" key={row}>
          {Array.from({ length: MEASURES_PER_ROW }, (_, index) => {
            const measure = row * MEASURES_PER_ROW + index + 1;

            return (
              <TimelineMeasure
                bars={barsByMeasure.get(measure) ?? []}
                beatsPerMeasure={findSegmentByMeasure(map, measure).beatsPerMeasure}
                dragging={dragging}
                events={eventsByMeasure.get(measure) ?? []}
                getEventLabel={getEventLabel}
                issuesByEventId={issuesByEventId}
                key={measure}
                measure={measure}
                onDragEnd={() => setDragging(null)}
                onDragStart={setDragging}
                onDropEvent={(eventId, position) => {
                  // A moved chip can be gone from the page before its dragend arrives
                  setDragging(null);
                  onDropEvent(eventId, position);
                }}
                onSelect={onSelect}
                ownTempo={measure === 1 ? ownTempo : undefined}
                selected={selected}
              />
            );
          })}
        </div>
      ))}

      <Button
        className="self-start"
        iconStart={<IconPlus className="h-3 w-3" />}
        onClick={() => setExtraRows((rows) => rows + 1)}
        size="small"
        type="button"
        variant="outlined"
      >
        More measures
      </Button>
    </div>
  );
};

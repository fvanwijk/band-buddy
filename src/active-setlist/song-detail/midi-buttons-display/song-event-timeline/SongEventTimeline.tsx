import type { CSSProperties, FC } from 'react';

import { getEventLabel } from '../../../../song-events/getEventLabel';
import { groupEventsByPosition } from '../../../../song-events/groupEventsByPosition';
import { eventTypeColors, eventTypeInfo } from '../../../../songs/form/events/eventTypeInfo';
import type { MidiEvent, SongEvent } from '../../../../types';
import { Button } from '../../../../ui/Button';
import { cn } from '../../../../utils/cn';

export type SongEventTimelineProps = {
  getButtonStyle?: (midiEventId: string) => CSSProperties | undefined;
  highlightedMidiEventId?: string | null;
  isDisabled?: (event: MidiEvent) => boolean;
  midiEvents: MidiEvent[];
  onTriggerEvent?: (event: MidiEvent) => void;
  songEvents: SongEvent[];
};

export const SongEventTimeline: FC<SongEventTimelineProps> = ({
  getButtonStyle,
  highlightedMidiEventId,
  isDisabled,
  midiEvents,
  onTriggerEvent,
  songEvents,
}) => {
  const midiEventLabels = new Map(midiEvents.map((midiEvent) => [midiEvent.id, midiEvent.label]));

  return (
    <section aria-label="Song events" className="space-y-2">
      <h3 className="text-xs font-semibold tracking-[0.25em] text-slate-400 uppercase">
        Song events
      </h3>
      <ol>
        {groupEventsByPosition(songEvents).map((group) => (
          <li key={group.key} className="group flex gap-3">
            <span className="mt-1.5 flex h-10 w-14 shrink-0 items-center justify-end text-xs font-medium text-slate-400">
              {group.beat === 1 ? group.measure : `M${group.measure}:B${group.beat}`}
            </span>
            {/* The line spans the full row so it reaches the next dot, only the first and last row end at their dot */}
            <div className="relative w-2.5 shrink-0">
              <span
                className={cn(
                  'relative z-10 mt-[21px] block h-2.5 w-2.5 rounded-full',
                  eventTypeColors[group.events[0].type].dot,
                )}
              />
              <span className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-slate-700 group-first:top-[26px] group-last:bottom-[calc(100%-26px)]" />
            </div>
            <ul
              className={cn(
                'my-1 min-w-0 flex-1 space-y-1 rounded-lg px-2 py-0.5',
                // Events at the same time share a faint background
                group.events.length > 1 && 'bg-slate-800/40',
              )}
            >
              {group.events.map((event) => {
                const midiEvent =
                  event.type === 'midiButton'
                    ? midiEvents.find((candidate) => candidate.id === event.midiEventId)
                    : undefined;
                const { icon, label } = eventTypeInfo[event.type];

                return (
                  <li key={event.id} className="flex min-h-10 items-center gap-2">
                    {midiEvent ? (
                      <Button
                        className={cn(
                          'max-w-full',
                          highlightedMidiEventId === midiEvent.id &&
                            'border-brand-300! bg-brand-400/30! ring-2 ring-brand-300/80',
                        )}
                        color="primary"
                        disabled={isDisabled?.(midiEvent)}
                        iconStart={<span className={eventTypeColors[event.type].icon}>{icon}</span>}
                        onClick={() => onTriggerEvent?.(midiEvent)}
                        size="medium"
                        style={getButtonStyle?.(midiEvent.id)}
                        variant="outlined"
                      >
                        {midiEvent.label}
                      </Button>
                    ) : (
                      <span
                        className="flex min-w-0 items-center gap-2 text-sm text-slate-200"
                        title={label}
                      >
                        <span className={cn('shrink-0', eventTypeColors[event.type].icon)}>
                          {icon}
                        </span>
                        <span className="min-w-0">{getEventLabel(event, midiEventLabels)}</span>
                      </span>
                    )}
                  </li>
                );
              })}
            </ul>
          </li>
        ))}
      </ol>
    </section>
  );
};

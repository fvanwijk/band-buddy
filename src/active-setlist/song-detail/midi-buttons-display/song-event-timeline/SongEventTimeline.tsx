import { type CSSProperties, type FC, useEffect, useRef } from 'react';

import { getEventLabel } from '../../../../song-events/getEventLabel';
import { groupEventsByPosition } from '../../../../song-events/groupEventsByPosition';
import { buildSongMap, positionToBeat } from '../../../../song-events/songMap';
import { eventTypeColors, eventTypeInfo } from '../../../../songs/form/events/eventTypeInfo';
import type { MidiEvent, SongEvent } from '../../../../types';
import { Button } from '../../../../ui/Button';
import { cn } from '../../../../utils/cn';
import { LyricsText } from '../../lyrics/LyricsText';
import { usePlaybackPosition } from '../../playbackPosition';

export type SongEventTimelineProps = {
  bpm?: number;
  getButtonStyle?: (midiEventId: string) => CSSProperties | undefined;
  highlightedMidiEventId?: string | null;
  isDisabled?: (event: MidiEvent) => boolean;
  midiEvents: MidiEvent[];
  onTriggerEvent?: (event: MidiEvent) => void;
  songEvents: SongEvent[];
  songKey?: string;
  timeSignature?: string;
  /** Semitones that lyrics in the events are transposed by */
  transpose?: number;
};

export const SongEventTimeline: FC<SongEventTimelineProps> = ({
  bpm,
  getButtonStyle,
  highlightedMidiEventId,
  isDisabled,
  midiEvents,
  onTriggerEvent,
  songEvents,
  songKey,
  timeSignature,
  transpose = 0,
}) => {
  const midiEventLabels = new Map(midiEvents.map((midiEvent) => [midiEvent.id, midiEvent.label]));
  const groups = groupEventsByPosition(songEvents);
  const position = usePlaybackPosition();
  // The song starts at 1:1, so a first event further on has a stretch of song in front of it
  const hasLeadIn = groups.length > 0 && (groups[0].measure > 1 || groups[0].beat > 1);
  const currentRowRef = useRef<HTMLLIElement>(null);

  // The row of the last event that has been reached
  const currentIndex = position
    ? groups.findLastIndex(
        (group) =>
          group.measure < position.measure ||
          (group.measure === position.measure && group.beat <= position.beat),
      )
    : -1;

  // How far the position is between a row and the next (-1 is the line before the first row), in
  // beats so that tempo and time signature changes in between are accounted for. Rows that have
  // passed are completely filled.
  const getProgress = (index: number) => {
    if (index < currentIndex) {
      return 1;
    }

    const next = groups[index + 1];
    if (index > currentIndex || !position || !next) {
      return 0;
    }

    const map = buildSongMap({ bpm: bpm ?? 100, events: songEvents, timeSignature });
    // The line before the first event starts at the beginning of the song
    const start = index < 0 ? 0 : positionToBeat(map, groups[index].measure, groups[index].beat);
    const end = positionToBeat(map, next.measure, next.beat);
    const current = positionToBeat(map, position.measure, position.beat);

    return Math.min(1, Math.max(0, (current - start) / (end - start)));
  };

  useEffect(() => {
    currentRowRef.current?.scrollIntoView?.({ behavior: 'smooth', block: 'nearest' });
  }, [currentIndex]);

  return (
    <section aria-label="Song events" className="space-y-2">
      <h3 className="text-xs font-semibold tracking-[0.25em] text-slate-400 uppercase">
        Song events
      </h3>
      <ol>
        {hasLeadIn && (
          <li aria-hidden className="relative flex h-6 gap-3">
            <span className="w-14 shrink-0" />
            <div className="relative w-2.5 shrink-0">
              <span className="absolute top-0 -bottom-6.5 left-1/2 w-0.5 -translate-x-1/2 bg-slate-700">
                <span
                  className="absolute inset-x-0 top-0 bg-white transition-[height] duration-300"
                  style={{ height: `${getProgress(-1) * 100}%` }}
                />
              </span>
            </div>
          </li>
        )}
        {groups.map((group, index) => (
          <li
            key={group.key}
            ref={index === currentIndex ? currentRowRef : undefined}
            aria-current={index === currentIndex ? 'step' : undefined}
            className="group flex gap-3"
          >
            <span
              className={cn(
                'mt-1.5 flex h-10 w-14 shrink-0 items-center justify-end text-xs font-medium text-slate-400',
                index <= currentIndex && 'text-slate-100',
              )}
            >
              {group.beat === 1 ? group.measure : `M${group.measure}:B${group.beat}`}
            </span>
            <div className="relative w-2.5 shrink-0">
              <span
                className={cn(
                  'relative z-10 mt-5.25 block h-2.5 w-2.5 rounded-full',
                  index <= currentIndex && 'ring-4 ring-white/30',
                  eventTypeColors[group.events[0].type].dot,
                )}
              />
              {/* From this dot to the next one, which is the part of the row below the dot plus the part of the next row above its dot */}
              {index < groups.length - 1 && (
                <span className="absolute top-6.5 -bottom-6.5 left-1/2 w-0.5 -translate-x-1/2 bg-slate-700">
                  <span
                    className="absolute inset-x-0 top-0 bg-white transition-[height] duration-300"
                    style={{ height: `${getProgress(index) * 100}%` }}
                  />
                </span>
              )}
            </div>
            {/* Groups are separated by extra spacing and a hairline that fades out, so it stays subtle */}
            <ul
              className={cn(
                'relative mt-1 mb-5 min-w-0 flex-1',
                index < groups.length - 1 &&
                  'after:absolute after:inset-x-0 after:-bottom-2.5 after:h-px after:bg-linear-to-r after:from-slate-600/50 after:to-transparent',
              )}
            >
              {group.events.map((event) => {
                const midiEvent =
                  event.type === 'midiButton'
                    ? midiEvents.find((candidate) => candidate.id === event.midiEventId)
                    : undefined;
                const { icon, label } = eventTypeInfo[event.type];

                // Text takes the space it needs, with its whitespace and newlines as they were entered
                if (event.type === 'text') {
                  return event.isLyrics ? (
                    <li key={event.id} className="min-w-0 overflow-x-auto py-1 first:pt-2.5">
                      <LyricsText lyrics={event.text} songKey={songKey} transpose={transpose} />
                    </li>
                  ) : (
                    <li
                      key={event.id}
                      className="py-1 text-sm wrap-break-word whitespace-pre-wrap text-slate-100 first:pt-2.5"
                    >
                      {event.text}
                    </li>
                  );
                }

                return (
                  <li key={event.id} className="flex min-h-10 items-center gap-2 py-0.5">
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

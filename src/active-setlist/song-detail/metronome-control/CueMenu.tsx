import type { FC } from 'react';
import { useEffect, useMemo, useRef } from 'react';

import { getEventLabel } from '../../../song-events/getEventLabel';
import { eventTypeColors, eventTypeInfo } from '../../../songs/form/events/eventTypeInfo';
import type { MidiEvent, SongEvent } from '../../../types';
import { cn } from '../../../utils/cn';

type CueMenuProps = {
  className?: string;
  events: SongEvent[];
  midiEvents?: MidiEvent[];
  onClose: () => void;
  onSelect: (event: SongEvent) => void;
};

export const CueMenu: FC<CueMenuProps> = ({ className, events, midiEvents, onClose, onSelect }) => {
  const menuRef = useRef<HTMLDivElement>(null);
  const midiEventLabels = useMemo(
    () => new Map((midiEvents ?? []).map((midiEvent) => [midiEvent.id, midiEvent.label])),
    [midiEvents],
  );

  useEffect(() => {
    menuRef.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !menuRef.current?.contains(event.target)) {
        onClose();
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div
      ref={menuRef}
      aria-label="Start from cue"
      className={cn(
        'absolute top-full left-0 z-60 mt-2 max-h-72 w-64 overflow-y-auto rounded-xl border border-slate-800 bg-slate-950 p-1 shadow-lg',
        className,
      )}
      role="menu"
    >
      {events.map((event) => (
        <button
          key={event.id}
          className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm text-slate-100 hover:bg-slate-800 focus:bg-slate-800 focus:outline-none"
          onClick={() => onSelect(event)}
          role="menuitem"
          type="button"
        >
          <span className="shrink-0 text-xs font-medium text-slate-400">
            M{event.measure}:B{event.beat}
          </span>
          <span
            className={cn('shrink-0', eventTypeColors[event.type].icon)}
            title={eventTypeInfo[event.type].label}
          >
            {eventTypeInfo[event.type].icon}
          </span>
          <span className="min-w-0 flex-1 truncate">{getEventLabel(event, midiEventLabels)}</span>
        </button>
      ))}
    </div>
  );
};

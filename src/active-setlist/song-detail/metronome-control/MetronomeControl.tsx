import { IconPlayerPlayFilled, IconPlayerStopFilled } from '@tabler/icons-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Output } from 'webmidi';

import { useGetCueOffsetBeats, useGetMixerVolume, useGetTtsVoice } from '../../../api/useSettings';
import { speakText } from '../../../hooks/speakText';
import { useLongPress } from '../../../hooks/useLongPress';
import { useSequencerTransport } from '../../../hooks/useSequencerTransport';
import { type SpokenPart, useSpokenParts } from '../../../hooks/useSpokenParts';
import type { SongLanguage } from '../../../schemas';
import type { CueEvent, MidiEvent, SongEvent } from '../../../types';
import { Button } from '../../../ui/Button';
import { useSetPlaybackPosition } from '../playbackPosition';
import { CueMenu } from './CueMenu';
import { PanicButton } from './PanicButton';

const isFirstBeat = ({ beat, measure }: { beat: number; measure: number }) =>
  measure === 1 && beat === 1;

const TOP_NAV_HEIGHT_PX = 56;

export type MetronomeControlProps = {
  bpm?: number;
  events?: SongEvent[];
  /** Element to render the play/pause button in while the inline button is scrolled out of view */
  floatingSlot?: HTMLElement | null;
  isReady: boolean;
  isSupported: boolean;
  midiEvents?: MidiEvent[];
  onBeatChange?: (beat: number, measure: number) => void;
  onStop?: () => void;
  outputs: Output[];
  songLanguage?: SongLanguage;
  songTitle?: string;
  timeSignature?: string;
};

export function MetronomeControl({
  bpm,
  events,
  floatingSlot,
  isReady,
  isSupported,
  midiEvents,
  onBeatChange,
  onStop,
  outputs,
  songLanguage,
  songTitle,
  timeSignature,
}: MetronomeControlProps) {
  // The volumes are read here, so changing them only renders this control and not the whole page
  const announcementVolume = useGetMixerVolume('announcement');
  const cueCountVolume = useGetMixerVolume('cueCount');
  const cueVolume = useGetMixerVolume('cue');
  const metronomeVolume = useGetMixerVolume('metronome');
  const songCountVolume = useGetMixerVolume('songCount');
  const hasBpm = !!bpm;
  const [isMetronomeRunning, setIsMetronomeRunning] = useState(false);
  const [isAnnouncing, setIsAnnouncing] = useState(false);
  const [isInlineButtonVisible, setIsInlineButtonVisible] = useState(true);
  const [isCueMenuOpen, setIsCueMenuOpen] = useState(false);
  const [isPanicked, setIsPanicked] = useState(false);
  const [metronomePulseKey, setMetronomePulseKey] = useState(0);
  const [startPosition, setStartPosition] = useState<{ beat: number; measure: number }>();
  const inlineButtonRef = useRef<HTMLDivElement>(null);
  const { cancel: cancelAnnouncement, speak: speakParts } = useSpokenParts();
  const cancelCueRef = useRef<(() => void) | null>(null);
  const ttsVoiceURI = useGetTtsVoice(songLanguage ?? 'en');
  const cueVoiceURI = useGetTtsVoice('en');
  const cueOffsetBeats = useGetCueOffsetBeats();

  useEffect(
    () => () => {
      cancelCueRef.current?.();
    },
    [],
  );

  useEffect(() => {
    const element = inlineButtonRef.current;
    if (!element || typeof IntersectionObserver === 'undefined') {
      return;
    }

    // The sticky top navigation covers the top of the viewport
    const observer = new IntersectionObserver(
      ([entry]) => setIsInlineButtonVisible(entry.isIntersecting),
      { rootMargin: `-${TOP_NAV_HEIGHT_PX}px 0px 0px 0px` },
    );
    observer.observe(element);

    return () => observer.disconnect();
  }, [hasBpm]);

  // Text is for reading and not a point to start from
  const sortedEvents = useMemo(
    () =>
      (events ?? [])
        .filter((event) => event.type !== 'text')
        .toSorted((a, b) => a.measure - b.measure || a.beat - b.beat),
    [events],
  );
  const cues = useMemo(
    () => sortedEvents.filter((event): event is CueEvent => event.type === 'cue'),
    [sortedEvents],
  );
  const closeCueMenu = useCallback(() => setIsCueMenuOpen(false), []);
  const isActive = isMetronomeRunning || isAnnouncing;
  const { consumeLongPress, handlers: longPressHandlers } = useLongPress({
    isEnabled: hasBpm && !isActive && sortedEvents.length > 0,
    onLongPress: () => setIsCueMenuOpen(true),
  });

  const metronomeOutput = useMemo(() => {
    if (!isSupported || !isReady || outputs.length === 0) {
      return undefined;
    }

    return outputs[0];
  }, [isReady, isSupported, outputs]);

  // Cues are always English, like the spoken count
  const handleCue = (text: string) => {
    cancelCueRef.current = speakText(text, {
      language: 'en',
      onDone: () => {},
      voiceURI: cueVoiceURI,
      volume: cueVolume,
    });
  };

  const { currentBeat, currentMeasure } = useSequencerTransport({
    bpm: bpm ?? 0,
    cueCountVolume: hasBpm ? cueCountVolume : 0,
    cueOffsetBeats,
    cueVolume: hasBpm ? cueVolume : 0,
    events,
    isPanicked,
    isRunning: hasBpm && isMetronomeRunning,
    metronomeVolume,
    midiOutput: metronomeOutput,
    // The beats trigger the MIDI buttons of the song, which panic mode turns off
    onBeatChange: isPanicked ? undefined : onBeatChange,
    onCue: handleCue,
    songCountVolume: hasBpm ? songCountVolume : 0,
    startPosition,
    timeSignature,
  });

  const setPlaybackPosition = useSetPlaybackPosition();
  const isCounting = hasBpm && isMetronomeRunning && currentMeasure > 0;
  useEffect(() => {
    setPlaybackPosition(isCounting ? { beat: currentBeat, measure: currentMeasure } : null);
  }, [currentBeat, currentMeasure, isCounting, setPlaybackPosition]);
  useEffect(() => () => setPlaybackPosition(null), [setPlaybackPosition]);

  if (!bpm) {
    return null;
  }

  const beatDurationSeconds = 60 / bpm;

  const startMetronome = (position?: { beat: number; measure: number }) => {
    setStartPosition(position);
    setIsPanicked(false);
    setIsAnnouncing(false);
    setIsMetronomeRunning(true);
    setMetronomePulseKey((key) => key + 1);
  };

  // The pre count starts after everything has been spoken
  const announceAndStart = (parts: SpokenPart[], position?: { beat: number; measure: number }) => {
    setIsAnnouncing(true);
    speakParts(parts, () => startMetronome(position));
  };

  const handleEventSelect = (event: SongEvent) => {
    const position = { beat: event.beat, measure: event.measure };
    setIsCueMenuOpen(false);

    // Other events have no text to announce, the pre count and their triggers play from the position
    if (event.type !== 'cue') {
      startMetronome(position);
      return;
    }

    // Cues are always English
    const volume = isFirstBeat(event) ? announcementVolume : cueVolume;
    if (volume > 0) {
      announceAndStart(
        [{ language: 'en', text: event.text, voiceURI: cueVoiceURI, volume }],
        position,
      );
      return;
    }

    startMetronome(position);
  };

  const handleMetronomeToggle = () => {
    if (consumeLongPress()) {
      return;
    }

    if (isMetronomeRunning || isAnnouncing) {
      cancelAnnouncement();
      cancelCueRef.current?.();
      cancelCueRef.current = null;
      setIsAnnouncing(false);
      setIsMetronomeRunning(false);
      setIsPanicked(false);
      onStop?.();
      return;
    }

    // A cue on the first beat is spoken right after the song title, before the pre count
    const firstCue = cues.find(isFirstBeat);
    const parts: SpokenPart[] = [];
    if (announcementVolume > 0 && songTitle) {
      parts.push({
        language: songLanguage,
        text: songTitle,
        voiceURI: ttsVoiceURI,
        volume: announcementVolume,
      });
    }
    // It is spoken like the announcement, so it has the same volume
    if (announcementVolume > 0 && firstCue) {
      parts.push({
        language: 'en',
        text: firstCue.text,
        voiceURI: cueVoiceURI,
        volume: announcementVolume,
      });
    }
    if (parts.length > 0) {
      announceAndStart(parts);
      return;
    }

    startMetronome();
  };

  const renderPanicButton = () =>
    isMetronomeRunning &&
    sortedEvents.length > 0 && (
      <PanicButton isPanicked={isPanicked} onPanic={() => setIsPanicked(true)} />
    );

  const isFloating = !isInlineButtonVisible && !!floatingSlot;

  const renderToggleButton = () => (
    <Button
      key={metronomePulseKey}
      className="metronome-pulse h-12 w-12 shrink-0 p-0 select-none"
      isIcon
      onClick={handleMetronomeToggle}
      style={{ animationDuration: `${beatDurationSeconds}s` }}
      title={isActive ? 'Stop metronome' : 'Start metronome, long press to choose a start point'}
      type="button"
      variant="outlined"
      {...longPressHandlers}
    >
      {isActive ? (
        <IconPlayerStopFilled className="h-6 w-6" />
      ) : (
        <IconPlayerPlayFilled className="h-6 w-6" />
      )}
    </Button>
  );

  return (
    <div className="flex items-center gap-2">
      <div className="flex items-center gap-2">
        {renderPanicButton()}
        <div ref={inlineButtonRef} className="relative">
          {renderToggleButton()}
          {isCueMenuOpen && !isActive && !isFloating && (
            <CueMenu
              events={sortedEvents}
              midiEvents={midiEvents}
              onClose={closeCueMenu}
              onSelect={handleEventSelect}
            />
          )}
        </div>
      </div>
      {isFloating &&
        createPortal(
          // The slot has no height, so the wrapper must not stretch to it
          <div className="flex items-center gap-2 self-start">
            {renderPanicButton()}
            <div className="relative">
              {renderToggleButton()}
              {isCueMenuOpen && !isActive && (
                <CueMenu
                  className="right-0 left-auto"
                  events={sortedEvents}
                  midiEvents={midiEvents}
                  onClose={closeCueMenu}
                  onSelect={handleEventSelect}
                />
              )}
            </div>
          </div>,
          floatingSlot,
        )}
      <span className="min-w-16 text-xs font-medium text-slate-300" title="Metronome counter">
        M{currentMeasure}:B{currentBeat}
      </span>
    </div>
  );
}

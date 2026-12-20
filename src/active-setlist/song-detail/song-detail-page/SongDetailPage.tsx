import { IconArrowLeft, IconArrowRight, IconEyeOff, IconMicrophone2Off } from '@tabler/icons-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';

import { useGetInstruments } from '../../../api/useInstruments';
import { useGetSetlist } from '../../../api/useSetlist';
import {
  useGetHideEmptyTabs,
  useGetLyricsZoom,
  useGetSheetMusicZoom,
  useSetLyricsZoom,
  useSetSheetMusicZoom,
} from '../../../api/useSettings';
import { useGetSongs } from '../../../api/useSong';
import { useSpotify } from '../../../contexts/SpotifyContext';
import { useMediaQuery } from '../../../hooks/useMediaQuery';
import { sendMidiActionToInstrument } from '../../../midi/sendProgramChangeToInstrument';
import { useMidiClock } from '../../../midi/useMidiClock';
import { useMidiDevices } from '../../../midi/useMidiDevices';
import { songDetailTabSchema } from '../../../schemas';
import { isLyricsTransposed } from '../../../songs/getDisplayedKey';
import { songHasTextNotes } from '../../../songs/songContent';
import type { MidiEvent } from '../../../types';
import { Alert } from '../../../ui/Alert';
import { Button } from '../../../ui/Button';
import { EditButton } from '../../../ui/EditButton';
import { EmptyStateBlock } from '../../../ui/empty-state-block/EmptyStateBlock';
import { Page } from '../../../ui/Page';
import { PageHeader } from '../../../ui/PageHeader';
import { Tabs } from '../../../ui/Tabs';
import { cn } from '../../../utils/cn';
import { DrawingOverlay } from '../lyrics/DrawingOverlay';
import { LyricsBlock } from '../lyrics/LyricsBlock';
import { MetronomeControl } from '../metronome-control/MetronomeControl';
import { StickyToolsSlotContext } from '../metronome-control/stickyToolsSlot';
import { MidiButtonsDisplay } from '../midi-buttons-display/MidiButtonsDisplay';
import { MixerButton } from '../mixer-button/MixerButton';
import { createPlaybackPositionStore, PlaybackPositionContext } from '../playbackPosition';
import { SettingsPanel } from '../settings-panel/SettingsPanel';
import { SheetMusicTab } from '../sheet-music-tab/SheetMusicTab';
import { SongStats } from '../song-stats/SongStats';
import { SpotifyPlayer } from '../spotify-player/SpotifyPlayer';
import { TextNotesBlock } from '../text-notes/TextNotesBlock';
import { YoutubePlayer } from '../youtube-player/YoutubePlayer';
import { hasSongChangeTrigger, songChangeTriggerState } from './songChangeTrigger';

export function SongDetailPage() {
  const midiEventHighlightTimeoutRef = useRef<number | null>(null);
  const { setlistId, setlistSongId, tab } = useParams<{
    setlistId: string;
    setlistSongId: string;
    tab: string;
  }>();
  const navigate = useNavigate();
  const location = useLocation();
  const shouldTriggerOnSongChange = hasSongChangeTrigger(location.state);

  const setlist = useGetSetlist(setlistId!);
  const instruments = useGetInstruments();
  const hideEmptyTabs = useGetHideEmptyTabs();
  const { isAuthenticated: isSpotifyConnected } = useSpotify();
  const songs = useGetSongs();
  const { isReady, isSupported, outputs } = useMidiDevices();

  const isWide = useMediaQuery('(min-width: 640px)');
  const zoom = useGetLyricsZoom();
  const setZoom = useSetLyricsZoom();
  const sheetMusicZoom = useGetSheetMusicZoom();
  const setSheetMusicZoom = useSetSheetMusicZoom();
  const [metronomeSlot, setMetronomeSlot] = useState<HTMLElement | null>(null);
  const [mobileSlot, setMobileSlot] = useState<HTMLElement | null>(null);
  const [toolsSlot, setToolsSlot] = useState<HTMLElement | null>(null);
  const toolsSlotContext = useMemo(
    () => ({ toolsSlot: isWide ? toolsSlot : null }),
    [isWide, toolsSlot],
  );
  const [playbackPositionStore] = useState(createPlaybackPositionStore);
  const [highlightedMidiEventId, setHighlightedMidiEventId] = useState<string | null>(null);
  const lastAutoTriggerPositionRef = useRef<string | null>(null);
  const lastSongChangeTriggerRef = useRef<string | null>(null);

  // Create songs map
  const songsMap = new Map(songs.map((song) => [song.id, song]));

  const instrumentsById = useMemo(
    () => new Map(instruments.map((instrument) => [instrument.id, instrument])),
    [instruments],
  );

  const isInstrumentOnline = useCallback(
    (instrumentId: string) => {
      const instrument = instrumentsById.get(instrumentId);
      return (
        isSupported && isReady && !!instrument && outputs.some((o) => o.id === instrument.midiInId)
      );
    },
    [instrumentsById, isReady, isSupported, outputs],
  );

  const isMidiButtonDisabled = useCallback(
    (event: MidiEvent) => {
      if (!isSupported || !isReady) {
        return true;
      }

      // Only disabled when every targeted instrument is offline
      return (
        event.events.length > 0 &&
        event.events.every((action) => {
          const instrument = instrumentsById.get(action.instrumentId);
          if (!instrument) {
            console.warn('Instrument not found for MIDI button');
            return true;
          }

          const output = outputs.find((o) => o.id === instrument.midiInId);
          if (!output) {
            console.warn('The MIDI input that is configured for the instrument is not available');
          }
          return !output;
        })
      );
    },
    [instrumentsById, isReady, isSupported, outputs],
  );

  // Find the current song's details from the setlist structure
  const currentSongRef = setlist?.sets
    .flatMap((set) => set.songs)
    .find((song) => song.id === setlistSongId);
  const currentSongId = currentSongRef?.songId;

  if (!setlist || !currentSongId) {
    throw new Error('Song not found');
  }

  // Flatten all sets into a single list of songs for easier navigation, ordered by setIndex and songIndex
  const songsFromSetlist = setlist.sets
    .toSorted((a, b) => a.setIndex - b.setIndex)
    .flatMap((set) =>
      set.songs
        .toSorted((a, b) => a.songIndex - b.songIndex)
        .map((songRef) => ({
          setlistSongId: songRef.id,
          songId: songRef.songId,
        })),
    );

  // Find current position in the flattened list
  const currentSongIndex = songsFromSetlist.findIndex((s) => s.setlistSongId === setlistSongId);

  if (currentSongIndex === -1) {
    throw new Error('Song not found');
  }

  const currentSong = songsMap.get(currentSongId);
  if (!currentSong) {
    throw new Error('Song not found');
  }

  // Every online instrument (deduplicated by device) follows the master clock of the song
  const clockOutputs = useMemo(() => {
    if (!isSupported || !isReady) {
      return [];
    }

    const outputIds = new Set(instruments.map((instrument) => instrument.midiInId));
    return outputs.filter((output) => outputIds.has(output.id));
  }, [instruments, isReady, isSupported, outputs]);

  useMidiClock({
    bpm: currentSong.bpm,
    isEnabled: !!currentSong.syncMasterClock,
    outputs: clockOutputs,
  });

  const midiEventsById = useMemo(
    () => new Map((currentSong.midiEvents || []).map((event) => [event.id, event])),
    [currentSong.midiEvents],
  );

  const parsedRouteTab = songDetailTabSchema.safeParse(tab);
  const selectedTab = parsedRouteTab.success ? parsedRouteTab.data : 'lyrics';

  const handleTriggerMidiEvent = useCallback(
    (event: MidiEvent) => {
      if (!isSupported || !isReady) {
        return;
      }

      event.events.forEach((action) => {
        const instrument = instrumentsById.get(action.instrumentId);
        if (!instrument) {
          console.warn('Instrument not found for MIDI button');
          return;
        }

        const selectedDevice = instrument.midiInId;
        if (!selectedDevice) {
          console.warn('No MIDI input device configured for the instrument');
          return;
        }

        sendMidiActionToInstrument(action, instrument, outputs);
      });

      setHighlightedMidiEventId(event.id);
      if (midiEventHighlightTimeoutRef.current !== null) {
        window.clearTimeout(midiEventHighlightTimeoutRef.current);
      }

      midiEventHighlightTimeoutRef.current = window.setTimeout(() => {
        setHighlightedMidiEventId(null);
        midiEventHighlightTimeoutRef.current = null;
      }, 1500);
    },
    [instrumentsById, isReady, isSupported, outputs],
  );

  const handleAutoTriggerMidiEvents = useCallback(
    (beat: number, measure: number) => {
      const triggerPosition = `${measure}:${beat}`;
      if (lastAutoTriggerPositionRef.current === triggerPosition) {
        return;
      }

      lastAutoTriggerPositionRef.current = triggerPosition;

      const triggers = (currentSong.events || []).filter((event) => event.type === 'midiButton');
      triggers.forEach((trigger) => {
        if (trigger.beat !== beat || trigger.measure !== measure) {
          return;
        }

        const midiEvent = midiEventsById.get(trigger.midiEventId);
        if (!midiEvent) {
          return;
        }

        handleTriggerMidiEvent(midiEvent);
      });
    },
    [currentSong.events, handleTriggerMidiEvent, midiEventsById],
  );

  // Send "trigger on song change" buttons when the song was explicitly selected (setlist click,
  // next/prev), as soon as MIDI is available. Not when returning from editing or reloading.
  useEffect(() => {
    if (!shouldTriggerOnSongChange || !isSupported || !isReady) {
      return;
    }

    if (lastSongChangeTriggerRef.current !== setlistSongId) {
      lastSongChangeTriggerRef.current = setlistSongId ?? null;
      (currentSong.midiEvents || [])
        .filter((event) => event.triggerOnSongChange)
        .forEach(handleTriggerMidiEvent);
    }

    void navigate(location, { replace: true, state: null });
  }, [
    currentSong.midiEvents,
    handleTriggerMidiEvent,
    isReady,
    isSupported,
    location,
    navigate,
    setlistSongId,
    shouldTriggerOnSongChange,
  ]);

  useEffect(() => {
    return () => {
      if (midiEventHighlightTimeoutRef.current !== null) {
        window.clearTimeout(midiEventHighlightTimeoutRef.current);
      }
    };
  }, []);

  // Get previous and next entries
  const previousEntry = currentSongIndex > 0 ? songsFromSetlist[currentSongIndex - 1] : null;
  const nextEntry =
    currentSongIndex < songsFromSetlist.length - 1 ? songsFromSetlist[currentSongIndex + 1] : null;

  const previousSong = previousEntry ? songsMap.get(previousEntry.songId) : null;
  const nextSong = nextEntry ? songsMap.get(nextEntry.songId) : null;

  const spotifyId = currentSong.spotifyId;
  const isSpotifyPlayerVisible = isSpotifyConnected && !!spotifyId;
  const youtubeId = currentSong.youtubeId;
  const isYoutubePlayerVisible = !!youtubeId;
  // Every player adds 52px (3.25rem) at the bottom; classes are listed in full for Tailwind
  const visiblePlayerCount = (isSpotifyPlayerVisible ? 1 : 0) + (isYoutubePlayerVisible ? 1 : 0);
  const textNotesHeightClass = [
    'h-[calc(100dvh-311px)]',
    'h-[calc(100dvh-363px)]',
    'h-[calc(100dvh-415px)]',
  ][visiblePlayerCount];
  const pagePaddingClass = ['pb-24.25', 'pb-37.25', 'pb-50.25'][visiblePlayerCount];

  const hasLyrics = !!currentSong.lyrics && currentSong.lyrics.trim().length > 0;
  const hasSheetMusic = !!currentSong.sheetMusicFilename;
  const hasNotes = songHasTextNotes(currentSong);
  const hasMidiEvents = !!currentSong.midiEvents && currentSong.midiEvents.length > 0;

  const allTabs = [
    {
      content:
        currentSong.lyrics && currentSong.lyrics.trim().length > 0 ? (
          <DrawingOverlay canvasType="lyrics" songId={currentSongId} zoom={zoom}>
            <LyricsBlock
              lyrics={currentSong.lyrics}
              songKey={currentSong.key}
              transpose={isLyricsTransposed(currentSong) ? currentSong.transpose : 0}
            />
          </DrawingOverlay>
        ) : (
          <EmptyStateBlock icon={<IconMicrophone2Off className="h-8 w-8" />}>
            No lyrics added yet
          </EmptyStateBlock>
        ),
      hasData: hasLyrics,
      id: 'lyrics',
      label: 'Lyrics',
    },
    {
      content: (
        <SheetMusicTab
          sheetMusicFilename={currentSong.sheetMusicFilename}
          songId={currentSongId}
          zoom={sheetMusicZoom}
        />
      ),
      hasData: hasSheetMusic,
      id: 'sheet-music',
      label: 'Sheet Music',
    },
    {
      content: (
        <div className={cn('flex flex-col', textNotesHeightClass)}>
          <DrawingOverlay canvasType="textNotes" songId={currentSongId} zoom={zoom}>
            <TextNotesBlock notes={currentSong.notes} />
          </DrawingOverlay>
        </div>
      ),
      hasData: hasNotes,
      id: 'text-notes',
      label: 'Text notes',
    },
    {
      content: (
        <div className="space-y-6">
          <MidiButtonsDisplay
            bpm={currentSong.bpm}
            highlightedMidiEventId={highlightedMidiEventId}
            instruments={instruments}
            isDisabled={isMidiButtonDisabled}
            isInstrumentOnline={isInstrumentOnline}
            midiEvents={currentSong.midiEvents}
            onTriggerEvent={handleTriggerMidiEvent}
            songEvents={currentSong.events}
            songKey={currentSong.key}
            timeSignature={currentSong.timeSignature}
            transpose={isLyricsTransposed(currentSong) ? currentSong.transpose : 0}
          />
        </div>
      ),
      hasData: hasMidiEvents,
      id: 'sequencer',
      label: 'Sequencer',
    },
  ];
  const isNotesAlwaysVisible = !!currentSong.alwaysShowNotes && !!currentSong.notes?.trim();
  const visibleTabs = (hideEmptyTabs ? allTabs.filter(({ hasData }) => hasData) : allTabs).filter(
    ({ id }) => !(isNotesAlwaysVisible && id === 'text-notes'),
  );

  // Mirrors the fallback in Tabs: an unavailable route tab implicitly activates the first visible tab
  const activeTabId = visibleTabs.find(({ id }) => id === selectedTab)?.id ?? visibleTabs[0]?.id;

  const actions = (
    <>
      <SongStats song={currentSong} />
      <div className="flex gap-2">
        <MixerButton />
        <SettingsPanel
          isSheetMusicTabActive={activeTabId === 'sheet-music'}
          onSheetMusicZoomChange={setSheetMusicZoom}
          onZoomChange={setZoom}
          sheetMusicZoom={sheetMusicZoom}
          song={currentSong}
          zoom={zoom}
        />
        <EditButton
          to={`/songs/edit/${currentSongId}/${selectedTab}?returnUrl=${encodeURIComponent(`/play/${setlistId}/${setlistSongId}/${selectedTab}`)}`}
        />
      </div>
    </>
  );

  return (
    <PlaybackPositionContext value={playbackPositionStore}>
      <StickyToolsSlotContext value={toolsSlotContext}>
        <Page className={pagePaddingClass}>
          <PageHeader
            action={isWide && <div className="flex items-center gap-6">{actions}</div>}
            backPath="/play"
            title={<div className="flex items-center gap-2">{currentSong.title}</div>}
            subtitle={currentSong.artist}
          />

          <MetronomeControl
            bpm={currentSong.bpm}
            cueOffsetBeats={currentSong.cueOffsetBeats}
            events={currentSong.events}
            floatingSlot={isWide ? metronomeSlot : mobileSlot}
            isReady={isReady}
            isSupported={isSupported}
            midiEvents={currentSong.midiEvents}
            onBeatChange={handleAutoTriggerMidiEvents}
            onStop={() => {
              lastAutoTriggerPositionRef.current = null;
            }}
            outputs={outputs}
            songLanguage={currentSong.language}
            songTitle={currentSong.title}
            timeSignature={currentSong.timeSignature}
          />

          {/* Below sm the actions scroll away, the metronome controls overlay this row and stick */}
          {!isWide && <div className="-mt-3 flex h-12 items-center gap-2">{actions}</div>}
          {!isWide && currentSong.bpm && (
            <div
              ref={setMobileSlot}
              className="sticky top-14 z-10 -mt-18 flex h-12 items-center gap-2 self-end"
            />
          )}

          {/* From sm up the metronome controls and drawing tools stick to the right. The row is centered between the header and the bottom of the tab strip, without taking space */}
          {isWide && (
            <div className="sticky top-14 z-10 -mt-5 -mb-13 flex h-12 items-center justify-end gap-2 self-end">
              <div ref={setMetronomeSlot} className="contents" />
              <div ref={setToolsSlot} className="contents" />
            </div>
          )}

          {visibleTabs.length > 0 ? (
            <Tabs
              activeTabId={selectedTab}
              banner={
                isNotesAlwaysVisible && (
                  <Alert
                    className="border-amber-300 bg-amber-400 px-4 py-3 text-base font-semibold text-slate-950"
                    severity="warning"
                  >
                    <span className="whitespace-pre-wrap">{currentSong.notes}</span>
                  </Alert>
                )
              }
              getTabHref={(tabId) => `/play/${setlistId}/${setlistSongId}/${tabId}`}
              tabs={visibleTabs}
            />
          ) : (
            <EmptyStateBlock icon={<IconEyeOff className="h-8 w-8" />}>
              No tabs with data. Add lyrics, sheet music, notes or MIDI buttons, or disable "Hide
              empty tabs" in the settings.
            </EmptyStateBlock>
          )}

          <nav className="fixed bottom-0 left-0 z-10 w-full bg-slate-950">
            <div className="mx-auto grid max-w-5xl grid-cols-2 gap-3 border-t border-slate-800 p-4">
              {previousEntry && (
                <Button
                  as={Link}
                  className="h-16 flex-1"
                  color="primary"
                  iconStart={<IconArrowLeft className="h-4 w-4" />}
                  state={songChangeTriggerState}
                  to={`/play/${setlistId}/${previousEntry.setlistSongId}`}
                  variant="outlined"
                >
                  {previousSong?.title || 'Previous'}
                </Button>
              )}
              {nextEntry && (
                <Button
                  as={Link}
                  className="col-start-2 h-16 flex-1"
                  color="primary"
                  iconEnd={<IconArrowRight className="h-4 w-4" />}
                  state={songChangeTriggerState}
                  to={`/play/${setlistId}/${nextEntry.setlistSongId}`}
                  variant="outlined"
                >
                  {nextSong?.title || 'Next'}
                </Button>
              )}
            </div>
            {isSpotifyPlayerVisible && (
              <SpotifyPlayer durationSeconds={currentSong.duration} spotifyId={spotifyId} />
            )}
            {isYoutubePlayerVisible && (
              <YoutubePlayer durationSeconds={currentSong.duration} youtubeId={youtubeId} />
            )}
          </nav>
        </Page>
      </StickyToolsSlotContext>
    </PlaybackPositionContext>
  );
}

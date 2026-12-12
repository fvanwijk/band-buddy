import { getPreCountBeats, getPreCountWord } from '../hooks/preCount';
import type { PreCountWord } from '../hooks/preCount';
import type { SongEvent } from '../types';
import { EventScheduler } from '../vendor/signal-player';
import type { SchedulableEvent } from '../vendor/signal-player';
import {
  findSegmentByBeat,
  findSegmentByMeasure,
  getCountIns,
  positionToBeat,
  positionToMs,
} from './songMap';
import type { SongMap, SongPosition, SongSegment } from './songMap';

export const TIMEBASE = 480; // Ticks per beat
export const LOOK_AHEAD_MS = 50;
export const POLL_INTERVAL_MS = 50;
// Speech synthesis takes some time to start, so cues are handed over earlier than other events
export const CUE_LEAD_MS = 150;
const CUE_LOOK_AHEAD_MS = LOOK_AHEAD_MS + CUE_LEAD_MS;
const MS_PER_MINUTE = 60_000;
const START_TOLERANCE_MS = 1;

export type ClickAccent = 'downbeat' | 'regular' | 'secondary' | 'subdivision';

type ClickOutput = {
  accent: ClickAccent;
  isCompound?: boolean;
  /** Position in the song, present only on a song beat, not on subdivisions or the pre count */
  position?: SongPosition;
  type: 'click';
};
type CountWordOutput = {
  isAccented?: boolean;
  /** The pre count before the song, or a count-in during the song */
  source: 'cue' | 'song';
  type: 'countWord';
  word: PreCountWord;
};
type CueOutput = { text: string; type: 'cue' };

type TransportOutputBody = ClickOutput | CountWordOutput | CueOutput;

export type TransportOutput = TransportOutputBody & {
  /** When to play it, in the time of performance.now() */
  timestamp: number;
};

type TrackEvent = SchedulableEvent & { output: TransportOutputBody };

type Track = {
  /** Wall-clock time (performance.now()) of tick 0 */
  anchor: number;
  /** Number of beats after which the track ends, Infinity for the last segment of the song */
  beatCount: number;
  bpm: number;
  isDone: boolean;
  isStarted: boolean;
  scheduler: EventScheduler<TrackEvent>;
  /** A track is started slightly before its anchor, so its first events are scheduled in time */
  startAheadMs: number;
};

type CreateTrackOptions = {
  anchor: number;
  beatCount: number;
  bpm: number;
  /** Clicks on every beat of the track when given */
  describeBeat?: (beat: number) => Omit<ClickOutput, 'type'>;
  /** Events with a fixed tick, like spoken words and cues */
  extraEvents?: TrackEvent[];
  /** How long before their time events are handed over, short for accurate timing */
  lookAheadMs?: number;
};

export type SongTransportOptions = {
  /** Beats to shift cues by, negative to play them earlier than their configured position */
  cueOffsetBeats?: number;
  events?: SongEvent[];
  /**
   * Whether the song starts with a spoken pre count and has spoken count-ins before tempo
   * changes and cues. Only evaluated when the transport is created.
   */
  /** Whether the song starts with the 2 bar pre count (clicks and spoken words). Requires isSpokenEnabled */
  isPreCountEnabled?: boolean;
  /**
   * Whether the song starts with a spoken pre count and has spoken count-ins before tempo
   * changes and cues. Only evaluated when the transport is created.
   */
  isSpokenEnabled: boolean;
  map: SongMap;
  /**
   * Position to start playing from instead of the beginning of the song. The pre count is played
   * in the tempo and time signature of that position and everything before it is skipped.
   */
  startPosition?: { beat?: number; measure: number };
  /** Wall-clock time (performance.now()) at which the transport starts */
  startWall: number;
};

export type SongTransport = {
  /**
   * Drops everything but the metronome: cues, spoken count-ins and later tempo and time signature
   * changes. The clicks go on in the tempo and time signature the song is in at that moment,
   * until the transport is discarded. For when the band is out of sync with the song.
   */
  panic: () => void;
  /** Events that have to be played before `now` + the look-ahead time, each only once */
  poll: (now: number) => TransportOutput[];
};

const SECONDARY_ACCENT_BEATS = 6;

const getAccent = (beatInMeasure: number, beatsPerMeasure: number): ClickAccent => {
  if (beatInMeasure === 0) {
    return 'downbeat';
  }

  return beatsPerMeasure === SECONDARY_ACCENT_BEATS && beatInMeasure === 3
    ? 'secondary'
    : 'regular';
};

const getSubdivisionAccent = (
  subdivision: number,
  beatsPerMeasure: number,
  subdivisionsPerBeat: number,
): ClickAccent => {
  if (subdivisionsPerBeat === 1) {
    return getAccent(subdivision % beatsPerMeasure, beatsPerMeasure);
  }
  if (subdivision % (beatsPerMeasure * subdivisionsPerBeat) === 0) {
    return 'downbeat';
  }
  return subdivision % subdivisionsPerBeat === 0 ? 'secondary' : 'subdivision';
};

const beatsToMs = (beats: number, bpm: number) => (beats * MS_PER_MINUTE) / bpm;

const createTrack = ({
  anchor,
  beatCount,
  bpm,
  describeBeat,
  extraEvents = [],
  lookAheadMs = LOOK_AHEAD_MS,
}: CreateTrackOptions): Track => {
  // The beat count is read from the track, because panic() makes a track endless
  const getEvents = (startTick: number, endTick: number) => {
    const events: TrackEvent[] = [];

    if (describeBeat) {
      const firstBeat = Math.max(0, Math.ceil(startTick / TIMEBASE));
      for (let beat = firstBeat; beat * TIMEBASE < endTick && beat < track.beatCount; beat++) {
        events.push({ output: { ...describeBeat(beat), type: 'click' }, tick: beat * TIMEBASE });
      }
    }

    for (const event of extraEvents) {
      if (event.tick >= startTick && event.tick < endTick) {
        events.push(event);
      }
    }

    return events.toSorted((a, b) => a.tick - b.tick);
  };

  const track: Track = {
    anchor,
    beatCount,
    bpm,
    isDone: false,
    isStarted: false,
    scheduler: new EventScheduler<TrackEvent>(getEvents, () => [], 0, TIMEBASE, lookAheadMs),
    startAheadMs: lookAheadMs + POLL_INTERVAL_MS,
  };

  return track;
};

const getSegmentBeatCount = (map: SongMap, segment: SongSegment) => {
  const next = map.segments[map.segments.indexOf(segment) + 1];
  return next ? next.startBeat - segment.startBeat : Infinity;
};

/**
 * Plays a song as a set of tracks that are each constant in tempo, so every track is scheduled
 * by its own single-tempo EventScheduler:
 * - a track for the pre count at the start of the song (clicks and spoken count);
 * - a track per tempo/time signature segment for its clicks;
 * - a track per segment for its cues, which are handed over earlier than the other events so they
 *   can be spoken on the beat;
 * - a track per tempo change for the spoken count-in, which overlaps the end of the segment
 *   before it. The segment before keeps clicking in its own tempo during the count-in.
 * Tracks are anchored on the wall clock, so they stay in sync without knowing about each other.
 */
export const createSongTransport = ({
  cueOffsetBeats = 0,
  events = [],
  isPreCountEnabled = true,
  isSpokenEnabled,
  map,
  startPosition,
  startWall,
}: SongTransportOptions): SongTransport => {
  const tracks: Track[] = [];
  const segmentTracks: Track[] = [];
  let preCountTrack: Track | undefined;
  const startSegment = startPosition
    ? findSegmentByMeasure(map, startPosition.measure)
    : map.segments[0];
  const startOffsetMs = startPosition
    ? positionToMs(map, startPosition.measure, startPosition.beat)
    : 0;

  const preCountBeats =
    isSpokenEnabled && isPreCountEnabled ? getPreCountBeats(startSegment.beatsPerMeasure) : 0;
  const playStart = startWall + beatsToMs(preCountBeats, startSegment.bpm);
  // Time 0 of the song, which lies in the past when starting from a later position
  const songStart = playStart - startOffsetMs;

  if (preCountBeats > 0) {
    const { beatsPerMeasure, subdivisionsPerBeat } = startSegment;
    const words = Array.from({ length: preCountBeats * subdivisionsPerBeat }, (_, beat) => ({
      beat,
      word: getPreCountWord(beat, beatsPerMeasure, subdivisionsPerBeat),
    }));

    preCountTrack = createTrack({
      anchor: startWall,
      beatCount: preCountBeats * subdivisionsPerBeat,
      bpm: startSegment.bpm * subdivisionsPerBeat,
      describeBeat: (beat) => ({
        accent: getSubdivisionAccent(beat, beatsPerMeasure, subdivisionsPerBeat),
        ...(subdivisionsPerBeat > 1 ? { isCompound: true } : {}),
      }),
      extraEvents: words.flatMap(({ beat, word }) =>
        word
          ? [
              {
                output: {
                  ...(subdivisionsPerBeat > 1
                    ? { isAccented: beat % subdivisionsPerBeat === 0 }
                    : {}),
                  source: 'song' as const,
                  type: 'countWord' as const,
                  word,
                },
                tick: beat * TIMEBASE,
              },
            ]
          : [],
      ),
    });
    tracks.push(preCountTrack);
  }

  const cueEventsBySegment = new Map<SongSegment, TrackEvent[]>();
  if (isSpokenEnabled) {
    for (const event of events) {
      // A cue on the very first beat is spoken before the pre count, so it isn't part of the song
      if (event.type !== 'cue' || (event.measure === 1 && event.beat === 1)) {
        continue;
      }

      // The offset can move a cue into an earlier segment, but not before the start of the song
      const configuredBeat = positionToBeat(map, event.measure, event.beat);
      const cueBeat = Math.max(0, configuredBeat + cueOffsetBeats);
      const addToSegment = (beat: number, output: TrackEvent['output']) => {
        const segment = findSegmentByBeat(map, beat);
        cueEventsBySegment.set(segment, [
          ...(cueEventsBySegment.get(segment) ?? []),
          { output, tick: (beat - segment.startBeat) * TIMEBASE },
        ]);
      };

      addToSegment(cueBeat, { text: event.text, type: 'cue' });

      if (event.preCount) {
        // The cue text takes the place of the first word, the rest of the count leads up to the
        // cue's configured position like the end of the song's own pre count
        const { beatsPerMeasure, subdivisionsPerBeat } = findSegmentByBeat(map, configuredBeat);
        const countLength = getPreCountBeats(beatsPerMeasure) * subdivisionsPerBeat;
        const subdivisionsBeforeCue = (configuredBeat - cueBeat) * subdivisionsPerBeat;
        for (let remaining = subdivisionsBeforeCue - 1; remaining > 0; remaining--) {
          const beat = configuredBeat - remaining / subdivisionsPerBeat;
          const countIndex = countLength - remaining;
          const word =
            remaining <= countLength
              ? getPreCountWord(countIndex, beatsPerMeasure, subdivisionsPerBeat)
              : null;
          if (word) {
            addToSegment(beat, {
              ...(subdivisionsPerBeat > 1
                ? { isAccented: countIndex % subdivisionsPerBeat === 0 }
                : {}),
              source: 'cue',
              type: 'countWord',
              word,
            });
          }
        }
      }
    }
  }

  for (const segment of map.segments) {
    const { beatsPerMeasure, subdivisionsPerBeat } = segment;
    const beatCount = getSegmentBeatCount(map, segment);

    const segmentTrack = createTrack({
      anchor: songStart + segment.startMs,
      beatCount: beatCount * subdivisionsPerBeat,
      bpm: segment.bpm * subdivisionsPerBeat,
      describeBeat: (subdivision) => {
        const beat = subdivision / subdivisionsPerBeat;
        return {
          accent: getSubdivisionAccent(subdivision, beatsPerMeasure, subdivisionsPerBeat),
          ...(subdivisionsPerBeat > 1 ? { isCompound: true } : {}),
          ...(subdivision % subdivisionsPerBeat === 0
            ? {
                position: {
                  beat: (beat % beatsPerMeasure) + 1,
                  measure: segment.startMeasure + Math.floor(beat / beatsPerMeasure),
                },
              }
            : {}),
        };
      },
    });
    tracks.push(segmentTrack);
    segmentTracks.push(segmentTrack);

    const cues = cueEventsBySegment.get(segment);
    if (cues) {
      tracks.push(
        createTrack({
          anchor: songStart + segment.startMs,
          beatCount,
          bpm: segment.bpm,
          extraEvents: cues,
          lookAheadMs: CUE_LOOK_AHEAD_MS,
        }),
      );
    }
  }

  if (isSpokenEnabled) {
    // A count-in that would start before the song can't be played, validation reports these
    for (const countIn of getCountIns(map).filter(({ startMs }) => startMs >= 0)) {
      tracks.push(
        createTrack({
          anchor: songStart + countIn.startMs,
          beatCount: countIn.beats,
          bpm: countIn.bpm,
          extraEvents: countIn.words.map(({ beatIndex, isAccented, word }) => ({
            output: {
              ...(isAccented !== undefined ? { isAccented } : {}),
              source: 'cue',
              type: 'countWord',
              word,
            },
            tick: beatIndex * TIMEBASE,
          })),
        }),
      );
    }
  }

  // Tracks of the song that end before the start position are never played
  const songTracks = new Set(tracks.slice(preCountBeats > 0 ? 1 : 0));
  for (const track of songTracks) {
    if (track.anchor + beatsToMs(track.beatCount, track.bpm) <= playStart) {
      track.isDone = true;
    }
  }

  const poll = (now: number) => {
    const outputs: TransportOutput[] = [];

    for (const track of tracks) {
      if (track.isDone || now + track.startAheadMs < track.anchor) {
        continue;
      }

      if (!track.isStarted) {
        track.scheduler.startAt(track.anchor);
        track.isStarted = true;
      }

      for (const { event, timestamp } of track.scheduler.readNextEvents(track.bpm, now)) {
        // Events before the start position are only there because the track began earlier. Their
        // timestamp can't be used for this, the scheduler clamps it to the present.
        const eventTime = track.anchor + beatsToMs(event.tick / TIMEBASE, track.bpm);
        if (!songTracks.has(track) || eventTime >= playStart - START_TOLERANCE_MS) {
          outputs.push({ ...event.output, timestamp });
        }
      }

      track.isDone = track.scheduler.scheduledTick >= track.beatCount * TIMEBASE;
    }

    return outputs.toSorted((a, b) => a.timestamp - b.timestamp);
  };

  const panic = () => {
    // The segment the song is in has started its track. Before the song starts, it's the first one.
    const current =
      segmentTracks.findLast((track) => track.isStarted) ??
      segmentTracks[map.segments.indexOf(startSegment)];

    for (const track of tracks) {
      if (track !== current && track !== preCountTrack) {
        track.isDone = true;
      }
    }

    // The scheduler carries on after the last beat it scheduled, so no click is lost or doubled
    current.beatCount = Infinity;
    current.isDone = false;
  };

  return { panic, poll };
};

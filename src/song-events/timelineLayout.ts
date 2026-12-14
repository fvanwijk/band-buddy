import type { SongEvent } from '../types';
import { beatToPosition, findSegmentByMeasure, getCountIns, positionToBeat } from './songMap';
import type { SongMap } from './songMap';

export const MEASURES_PER_ROW = 4;
const MIN_MEASURES = 8;

type TimelineMeasureCountOptions = {
  /** Number of measures the song's duration comes down to, when known */
  estimatedMeasures?: number | null;
  events: SongEvent[];
  /** Rows of measures added by the user */
  extraRows?: number;
};

/** Number of measures to show: the song, with room after the last event, in whole rows */
export const getTimelineMeasureCount = ({
  estimatedMeasures,
  events,
  extraRows = 0,
}: TimelineMeasureCountOptions) => {
  const lastEventMeasure = Math.max(0, ...events.map(({ measure }) => measure));
  const needed = Math.max(MIN_MEASURES, estimatedMeasures ?? 0, lastEventMeasure + 1);

  return (Math.ceil(needed / MEASURES_PER_ROW) + extraRows) * MEASURES_PER_ROW;
};

/** The part of a measure that a count-in covers, as fractions of the measure's width */
export type CountInBar = {
  bpm: number;
  /** Where in the measure the count-in starts: 0 is the start, 0.5 the middle */
  left: number;
  measure: number;
  width: number;
};

/**
 * The measures every count-in is spoken over. A count-in starts somewhere in the measure before
 * the tempo change, so the bar starts there and runs to the end of the measure.
 */
export const getCountInBars = (map: SongMap): CountInBar[] =>
  getCountIns(map)
    // A count-in before the start of the song can't be played
    .filter(({ startMs }) => startMs >= 0)
    .flatMap(({ bpm, measure: changeMeasure, startPosition }) =>
      Array.from({ length: changeMeasure - startPosition.measure }, (_, index): CountInBar => {
        const measure = startPosition.measure + index;
        const { beatsPerMeasure } = findSegmentByMeasure(map, measure);
        const left = index === 0 ? (startPosition.beat - 1) / beatsPerMeasure : 0;

        return { bpm, left, measure, width: 1 - left };
      }),
    );

/** Spreads bars over rows so that no two bars in a row overlap */
export const packBarsIntoRows = <T extends { left: number; width: number }>(bars: T[]): T[][] => {
  const rows: T[][] = [];
  for (const bar of bars.toSorted((a, b) => a.left - b.left)) {
    const row = rows.find((items) => {
      const last = items[items.length - 1];
      return last.left + last.width <= bar.left + 1e-9;
    });
    if (row) {
      row.push(bar);
    } else {
      rows.push([bar]);
    }
  }
  return rows;
};

/** The part of a measure that is filled for a cue, as fractions of the measure's width */
export type CueBar = {
  left: number;
  measure: number;
  /** Whether the cue is counted in, instead of only being spoken earlier */
  preCount: boolean;
  text: string;
  width: number;
};

/**
 * The stretch before every cue that it is spoken earlier because of the cue offset. The bar runs
 * from where the cue is spoken to the cue's configured position.
 */
export const getCueBars = (map: SongMap, events: SongEvent[], cueOffsetBeats: number): CueBar[] =>
  events.flatMap((event) => {
    // A cue on the very first beat is spoken before the pre count and can't move earlier
    if (event.type !== 'cue' || (event.measure === 1 && event.beat === 1)) {
      return [];
    }

    const configuredBeat = positionToBeat(map, event.measure, event.beat);
    const spokenBeat = Math.max(0, configuredBeat + cueOffsetBeats);
    if (spokenBeat >= configuredBeat) {
      return [];
    }

    const start = beatToPosition(map, spokenBeat);
    const end = { beat: event.beat, measure: event.measure };

    return Array.from({ length: end.measure - start.measure + 1 }, (_, index): CueBar[] => {
      const measure = start.measure + index;
      const { beatsPerMeasure } = findSegmentByMeasure(map, measure);
      const left = measure === start.measure ? (start.beat - 1) / beatsPerMeasure : 0;
      const right = measure === end.measure ? (end.beat - 1) / beatsPerMeasure : 1;

      return right > left
        ? [{ left, measure, preCount: !!event.preCount, text: event.text, width: right - left }]
        : [];
    }).flat();
  });

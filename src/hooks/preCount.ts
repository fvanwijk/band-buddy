import eightUrl from '../assets/pre-count/eight.wav?url';
import eighteenUrl from '../assets/pre-count/eighteen.wav?url';
import elevenUrl from '../assets/pre-count/eleven.wav?url';
import fifteenUrl from '../assets/pre-count/fifteen.wav?url';
import fiveUrl from '../assets/pre-count/five.wav?url';
import fourUrl from '../assets/pre-count/four.wav?url';
import fourteenUrl from '../assets/pre-count/fourteen.wav?url';
import nineUrl from '../assets/pre-count/nine.wav?url';
import nineteenUrl from '../assets/pre-count/nineteen.wav?url';
import oneUrl from '../assets/pre-count/one.wav?url';
import sevenUrl from '../assets/pre-count/seven.wav?url';
import seventeenUrl from '../assets/pre-count/seventeen.wav?url';
import sixUrl from '../assets/pre-count/six.wav?url';
import sixteenUrl from '../assets/pre-count/sixteen.wav?url';
import tenUrl from '../assets/pre-count/ten.wav?url';
import thirteenUrl from '../assets/pre-count/thirteen.wav?url';
import threeUrl from '../assets/pre-count/three.wav?url';
import twelveUrl from '../assets/pre-count/twelve.wav?url';
import twentyUrl from '../assets/pre-count/twenty.wav?url';
import twoUrl from '../assets/pre-count/two.wav?url';

const WORD_URLS = {
  eight: eightUrl,
  eighteen: eighteenUrl,
  eleven: elevenUrl,
  fifteen: fifteenUrl,
  five: fiveUrl,
  four: fourUrl,
  fourteen: fourteenUrl,
  nine: nineUrl,
  nineteen: nineteenUrl,
  one: oneUrl,
  seven: sevenUrl,
  seventeen: seventeenUrl,
  six: sixUrl,
  sixteen: sixteenUrl,
  ten: tenUrl,
  thirteen: thirteenUrl,
  three: threeUrl,
  twelve: twelveUrl,
  twenty: twentyUrl,
  two: twoUrl,
};

export type PreCountWord = keyof typeof WORD_URLS;

const COUNTED_WORDS: PreCountWord[] = [
  'one',
  'two',
  'three',
  'four',
  'five',
  'six',
  'seven',
  'eight',
  'nine',
  'ten',
  'eleven',
  'twelve',
  'thirteen',
  'fourteen',
  'fifteen',
  'sixteen',
  'seventeen',
  'eighteen',
  'nineteen',
  'twenty',
];

/** Compound meters have a one-measure pre count; other meters use two measures. */
export const getPreCountBeats = (beatsPerMeasure: number, subdivisionsPerBeat = 1) =>
  beatsPerMeasure * (subdivisionsPerBeat > 1 ? 1 : 2);

/**
 * Word to speak on a pre count subdivision (0-based), or null for silence.
 * 4/4: "one . two . | one two three four".
 * 3/4: "one two three | one two three".
 * 6/8: "one two three four five six".
 */
export const getPreCountWord = (
  beat: number,
  beatsPerMeasure: number,
  subdivisionsPerBeat = 1,
): PreCountWord | null => {
  if (subdivisionsPerBeat > 1) {
    const subdivision = beat % (beatsPerMeasure * subdivisionsPerBeat);
    return COUNTED_WORDS[subdivision % COUNTED_WORDS.length];
  }

  if (beatsPerMeasure === 3) {
    return COUNTED_WORDS[beat % 3] ?? null;
  }

  const grouped = beatsPerMeasure > 3 && beatsPerMeasure % 3 === 0;

  if (beat < beatsPerMeasure) {
    if (beat === 0) {
      return 'one';
    }

    const secondWordBeat = grouped
      ? 3 * Math.ceil(beatsPerMeasure / 6)
      : Math.ceil(beatsPerMeasure / 2);
    return beatsPerMeasure > 1 && beat === secondWordBeat ? 'two' : null;
  }

  const countBeat = beat - beatsPerMeasure;
  if (grouped) {
    const group = Math.floor(countBeat / 3);
    const positionInGroup = countBeat % 3;
    return COUNTED_WORDS[positionInGroup === 0 ? group : positionInGroup] ?? null;
  }

  return countBeat < 4 ? COUNTED_WORDS[countBeat] : null;
};

let buffersPromise: Promise<Record<PreCountWord, AudioBuffer>> | null = null;

export const loadPreCountBuffers = (ctx: AudioContext) => {
  buffersPromise ??= Promise.all(
    COUNTED_WORDS.map(async (word) => {
      const response = await fetch(WORD_URLS[word]);
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer());
      return [word, buffer] as const;
    }),
  )
    .then((entries) => Object.fromEntries(entries) as Record<PreCountWord, AudioBuffer>)
    .catch((error: unknown) => {
      buffersPromise = null;
      throw error;
    });

  return buffersPromise;
};

import { getBeatsPerMeasure } from '../../song-events/songMap';

/**
 * Calculate number of measures based on duration, BPM, and time signature
 * Returns null if any required value is missing or invalid
 */
export function calculateMeasures(
  duration: number | undefined,
  bpm: number | undefined,
  timeSignature: string | undefined,
): number | null {
  if (!duration || !bpm || !timeSignature) return null;

  const totalSeconds = duration;
  if (totalSeconds <= 0) return null;

  const [numerator] = timeSignature.split('/');
  if (isNaN(parseInt(numerator, 10))) return null;

  const beatsPerMeasure = getBeatsPerMeasure(timeSignature);

  // Calculate beats per second
  const beatsPerSecond = bpm / 60;

  // Calculate total beats
  const totalBeats = totalSeconds * beatsPerSecond;

  // Calculate measures
  const measures = totalBeats / beatsPerMeasure;

  return Math.round(measures);
}

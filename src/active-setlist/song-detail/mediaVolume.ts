// Music players use half their native range to roughly match the metronome and speech at 100%.
const MAX_MEDIA_VOLUME = 0.5;

export const toMediaVolume = (volume: number): number =>
  (Math.max(0, Math.min(100, volume)) / 100) * MAX_MEDIA_VOLUME;

export const fromMediaVolume = (volume: number): number =>
  Math.round(Math.max(0, Math.min(1, volume / MAX_MEDIA_VOLUME)) * 100);

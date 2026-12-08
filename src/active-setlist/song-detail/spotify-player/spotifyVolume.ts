// Spotify uses half its native range to roughly match the metronome and speech at 100%.
const MAX_SPOTIFY_VOLUME = 0.5;

/** Converts a mixer volume (0-100) to the volume (0-1) of the Spotify player */
export const toSpotifyVolume = (volume: number): number =>
  (Math.max(0, Math.min(100, volume)) / 100) * MAX_SPOTIFY_VOLUME;

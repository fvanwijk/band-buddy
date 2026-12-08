import type { Tables, Values } from 'tinybase';
import { z, ZodError } from 'zod';

const v5BackupPayload = z.object({
  tables: z.record(z.string(), z.record(z.string(), z.unknown())),
  values: z.record(z.string(), z.unknown()).optional(),
  version: z.literal(5),
});

// Version 5 stored volumes as plain numbers, anything else is ignored
const legacyVolumeSchema = z.number().min(0).max(100);

/**
 * Migrate from backup version 5 to version 6
 *
 * Changes:
 * - Group the volumes in the 'mixer' value, a JSON object with the level of every channel
 * - metronomeVolume becomes the metronome channel
 * - preCountVolume becomes the cue, cueCount and songCount channels, as it covered all of them.
 *   The song announcement was only spoken when it was above 0, so it is muted when it was 0.
 * - Remove metronomeVolume and preCountVolume
 * - Remove showSpotifyPlayer and showYoutubePlayer, the players are always shown for songs with a
 *   Spotify track or YouTube ID
 * - Channels without an old volume are left out, so they get their default
 */
export function migrateV5ToV6(input: unknown): {
  tables: Tables;
  values: Values;
} {
  let parsed;
  try {
    parsed = v5BackupPayload.parse(input);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new Error('The backup file format is invalid or corrupted.');
    }
    throw error;
  }

  const {
    metronomeVolume,
    preCountVolume,
    showSpotifyPlayer: _showSpotifyPlayer,
    showYoutubePlayer: _showYoutubePlayer,
    ...values
  } = (parsed.values ?? {}) as Values;
  const mixer: Record<string, number> = {};

  const metronome = legacyVolumeSchema.safeParse(metronomeVolume);
  if (metronome.success) {
    mixer.metronome = metronome.data;
  }

  const preCount = legacyVolumeSchema.safeParse(preCountVolume);
  if (preCount.success) {
    mixer.cue = preCount.data;
    mixer.cueCount = preCount.data;
    mixer.songCount = preCount.data;
    if (preCount.data === 0) {
      mixer.announcement = 0;
    }
  }

  if (Object.keys(mixer).length > 0) {
    values.mixer = JSON.stringify(
      Object.fromEntries(Object.entries(mixer).toSorted(([a], [b]) => a.localeCompare(b))),
    );
  }

  return {
    tables: parsed.tables as Tables,
    values,
  };
}

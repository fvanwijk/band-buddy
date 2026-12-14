import type { Tables, Values } from 'tinybase';
import { z, ZodError } from 'zod';

const v6BackupPayload = z.object({
  tables: z.record(z.string(), z.record(z.string(), z.unknown())),
  values: z.record(z.string(), z.unknown()).optional(),
  version: z.literal(6),
});

/**
 * Migrate from backup version 6 to version 7
 *
 * Changes:
 * - The MIDI buttons tab became the sequencer tab, so a default tab of 'midi' becomes 'sequencer'
 */
export function migrateV6ToV7(input: unknown): {
  tables: Tables;
  values: Values;
} {
  let parsed;
  try {
    parsed = v6BackupPayload.parse(input);
  } catch (error) {
    if (error instanceof ZodError) {
      throw new Error('The backup file format is invalid or corrupted.');
    }
    throw error;
  }

  const songs = Object.fromEntries(
    Object.entries(parsed.tables.songs ?? {}).map(([id, song]) => {
      const row = song as Record<string, unknown>;

      return [id, row.defaultTab === 'midi' ? { ...row, defaultTab: 'sequencer' } : row];
    }),
  );

  return {
    tables: (parsed.tables.songs ? { ...parsed.tables, songs } : parsed.tables) as Tables,
    values: (parsed.values ?? {}) as Values,
  };
}

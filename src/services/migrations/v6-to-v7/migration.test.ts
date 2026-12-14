import { describe, expect, it } from 'vite-plus/test';

import { migrateV6ToV7 } from './migration';

describe('v6-to-v7 migration', () => {
  it('renames the midi default tab of songs to sequencer', () => {
    const result = migrateV6ToV7({
      tables: {
        songs: {
          '1': { defaultTab: 'midi', title: 'Song 1' },
          '2': { defaultTab: 'lyrics', title: 'Song 2' },
          '3': { title: 'Song 3' },
        },
      },
      values: { locale: 'en-US' },
      version: 6,
    });

    expect(result.tables.songs).toEqual({
      '1': { defaultTab: 'sequencer', title: 'Song 1' },
      '2': { defaultTab: 'lyrics', title: 'Song 2' },
      '3': { title: 'Song 3' },
    });
    expect(result.values).toEqual({ locale: 'en-US' });
  });

  it('migrates a backup without songs or values', () => {
    expect(migrateV6ToV7({ tables: {}, version: 6 })).toEqual({ tables: {}, values: {} });
  });
});

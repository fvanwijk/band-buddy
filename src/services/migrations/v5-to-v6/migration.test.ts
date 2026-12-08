import { describe, expect, it } from 'vite-plus/test';

import { migrateV5ToV6 } from './migration';

describe('v5-to-v6 migration', () => {
  it('groups the volumes in the mixer value', () => {
    const result = migrateV5ToV6({
      tables: { songs: { '1': { title: 'Song 1' } } },
      values: { locale: 'en-US', metronomeVolume: 70, preCountVolume: 40 },
      version: 5,
    });

    expect(result.tables).toEqual({ songs: { '1': { title: 'Song 1' } } });
    expect(result.values).toEqual({
      locale: 'en-US',
      mixer: JSON.stringify({ cue: 40, cueCount: 40, metronome: 70, songCount: 40 }),
    });
  });

  it('mutes the song announcement together with the pre count', () => {
    const result = migrateV5ToV6({
      tables: {},
      values: { metronomeVolume: 100, preCountVolume: 0 },
      version: 5,
    });

    expect(JSON.parse(result.values.mixer as string)).toEqual({
      announcement: 0,
      cue: 0,
      cueCount: 0,
      metronome: 100,
      songCount: 0,
    });
  });

  it('leaves out the mixer when there are no valid volumes', () => {
    const result = migrateV5ToV6({
      tables: {},
      values: { locale: 'en-US', metronomeVolume: 'loud', preCountVolume: 120 },
      version: 5,
    });

    expect(result.values).toEqual({ locale: 'en-US' });
  });

  it('removes the settings to show the Spotify and YouTube players', () => {
    const result = migrateV5ToV6({
      tables: {},
      values: { locale: 'en-US', showSpotifyPlayer: true, showYoutubePlayer: true },
      version: 5,
    });

    expect(result.values).toEqual({ locale: 'en-US' });
  });

  it('migrates a backup without values', () => {
    expect(migrateV5ToV6({ tables: {}, version: 5 }).values).toEqual({});
  });
});

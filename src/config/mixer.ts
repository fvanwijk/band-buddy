import { type MixerChannel, mixerLevelsSchema } from '../schemas';

const defaultLevels = mixerLevelsSchema.parse({});

export const MIXER_CHANNELS: Record<
  MixerChannel,
  { defaultVolume: number; label: string; shortLabel: string }
> = {
  announcement: {
    defaultVolume: defaultLevels.announcement,
    label: 'Song announcement',
    shortLabel: 'Announce',
  },
  cue: { defaultVolume: defaultLevels.cue, label: 'Cue', shortLabel: 'Voice' },
  cueCount: {
    defaultVolume: defaultLevels.cueCount,
    label: 'Cue count-in',
    shortLabel: 'Count-in',
  },
  metronome: {
    defaultVolume: defaultLevels.metronome,
    label: 'Metronome',
    shortLabel: 'Metronome',
  },
  songCount: {
    defaultVolume: defaultLevels.songCount,
    label: 'Song count-in',
    shortLabel: 'Count-in',
  },
  spotify: { defaultVolume: defaultLevels.spotify, label: 'Spotify', shortLabel: 'Spotify' },
  youtube: { defaultVolume: defaultLevels.youtube, label: 'YouTube', shortLabel: 'YouTube' },
};

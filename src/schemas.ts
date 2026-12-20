import { z } from 'zod';

// MIDI events are stored as JSON in the songs table.
// Each button can trigger multiple MIDI messages across instruments.
const midiProgramChangeActionSchema = z.object({
  instrumentId: z.string(),
  programChange: z.number().int().min(0).max(511),
  type: z.literal('programChange').optional(),
});
const midiControlChangeActionSchema = z.object({
  controller: z.number().int().min(0).max(127),
  instrumentId: z.string(),
  type: z.literal('controlChange'),
  value: z.number().int().min(0).max(127),
});
const midiNrpnActionSchema = z.object({
  instrumentId: z.string(),
  parameterLsb: z.number().int().min(0).max(127),
  parameterMsb: z.number().int().min(0).max(127),
  type: z.literal('nrpn'),
  valueLsb: z.number().int().min(0).max(127).optional(),
  valueMsb: z.number().int().min(0).max(127),
});
export const midiEventActionSchema = z.union([
  midiProgramChangeActionSchema,
  midiControlChangeActionSchema,
  midiNrpnActionSchema,
]);
export const midiEventBaseSchema = z.object({
  events: z.array(midiEventActionSchema).min(1),
  label: z.string(),
  triggerOnSongChange: z.boolean().optional(),
});
export const midiEventSchema = midiEventBaseSchema.extend({ id: z.string() });

// Song events happen at a measure and beat while the metronome is running.
// Tempo and time signature changes are always on the first beat of a measure, because the count-in
// of one measure leading up to the change ends on the downbeat.
const songEventPositionSchema = z.object({
  beat: z.number().int().min(1).max(16),
  id: z.string(),
  measure: z.number().int().min(1),
});
export const cueEventSchema = songEventPositionSchema.extend({
  preCount: z.boolean().optional(),
  text: z.string().min(1),
  type: z.literal('cue'),
});
// A marker is only a label in the timeline and a point to start the metronome from
export const markerEventSchema = songEventPositionSchema.extend({
  text: z.string().min(1),
  type: z.literal('marker'),
});
export const midiButtonEventSchema = songEventPositionSchema.extend({
  midiEventId: z.string(),
  type: z.literal('midiButton'),
});
// Text is shown verbatim in the timeline, whitespace and newlines included. As lyrics it is
// monospaced with the chords highlighted.
export const textEventSchema = songEventPositionSchema.extend({
  isLyrics: z.boolean().optional(),
  text: z.string().min(1),
  type: z.literal('text'),
});
export const tempoChangeEventSchema = songEventPositionSchema.extend({
  beat: z.literal(1),
  bpm: z.number().min(1).max(300),
  // Counted in unless set to false, because a subtle tempo change doesn't need it
  countIn: z.boolean().optional(),
  type: z.literal('tempoChange'),
});
export const timeSignatureChangeEventSchema = songEventPositionSchema.extend({
  beat: z.literal(1),
  timeSignature: z.string().regex(/^\d+\/\d+$/),
  type: z.literal('timeSignatureChange'),
});
export const songEventSchema = z.discriminatedUnion('type', [
  cueEventSchema,
  markerEventSchema,
  midiButtonEventSchema,
  tempoChangeEventSchema,
  textEventSchema,
  timeSignatureChangeEventSchema,
]);

// Instrument
export const instrumentTableSchema = z.object({
  midiChannels: z.string().optional(),
  midiInId: z.string(),
  midiInName: z.string(),
  midiOutId: z.string().optional(),
  midiOutName: z.string().optional(),
  name: z.string(),
  programNames: z.string().optional(),
});
export const instrumentSchema = instrumentTableSchema.extend({
  id: z.string(),
  midiChannels: z.array(z.number().int().min(1).max(16)).optional(),
  programNames: z.record(z.number(), z.string()).optional(),
});

export const songDetailTabSchema = z.enum(['lyrics', 'text-notes', 'sheet-music', 'sequencer']);
export const songDetailTabs = songDetailTabSchema.options;
export type SongDetailTab = z.infer<typeof songDetailTabSchema>;
export const songDefaultTabSchema = z.enum(['auto', ...songDetailTabs]);
export type SongDefaultTab = z.infer<typeof songDefaultTabSchema>;

export const songLanguageSchema = z.enum(['en', 'nl']);
export type SongLanguage = z.infer<typeof songLanguageSchema>;

// Song
export const songTableSchema = z.object({
  alwaysShowNotes: z.boolean().optional(),
  artist: z.string(),
  bpm: z.number().optional(),
  canvasPaths: z.string().optional(), // Stored as JSON string
  cueOffsetBeats: z.number().optional(), // Overrides the global cue offset
  defaultTab: z.string().optional(),
  duration: z.number().optional(),
  events: z.string().optional(), // Stored as JSON string
  isDeleted: z.boolean().optional(),
  key: z.string().optional(),
  language: z.string().optional(),
  lyrics: z.string().optional(),
  lyricsCanvasPaths: z.string().optional(), // Stored as JSON string
  midiEvents: z.string().optional(), // Stored as JSON string
  notes: z.string().optional(),
  sheetMusicFilename: z.string().optional(),
  spotifyId: z.string().optional(),
  syncMasterClock: z.boolean().optional(),
  textNotesCanvasPaths: z.string().optional(), // Stored as JSON string
  timeSignature: z.string().optional(),
  title: z.string(),
  transpose: z.number().optional(),
  transposeLyrics: z.boolean().optional(),
  youtubeId: z.string().optional(),
});
export const songSchema = songTableSchema.extend({
  canvasPaths: z.array(z.unknown()).optional(),
  defaultTab: songDefaultTabSchema.optional(),
  events: z.array(songEventSchema).optional(),
  id: z.string(),
  language: songLanguageSchema.optional(),
  lyricsCanvasPaths: z.array(z.unknown()).optional(),
  midiEvents: z.array(midiEventSchema).optional(),
  textNotesCanvasPaths: z.array(z.unknown()).optional(),
});

// Setlist Song ---
export const setlistSongTableSchema = z.object({
  setId: z.string(),
  songId: z.string(),
  songIndex: z.number(),
});
export const setlistSongSchema = setlistSongTableSchema.extend({ id: z.string() });

// Setlist Set
export const setlistSetTableSchema = z.object({
  name: z.string().optional(),
  setIndex: z.number(),
  setlistId: z.string(),
});
export const setlistSetSchema = setlistSetTableSchema.extend({ id: z.string() });

// Setlist
export const setlistTableSchema = z.object({
  date: z.string(),
  title: z.string(),
  venue: z.string().optional(),
});
export const setlistSchema = setlistTableSchema.extend({ id: z.string() });

// --- Settings values ---
// Volume levels (0-100) of the mixer channels. The defaults are meant for turning up the volume
// of the device: the announcement and count-in play while the band is silent so they are the
// softest, the cues must stand out above the playing band so they are the loudest, and the
// metronome sits in between. Music starts at half so a song is never unexpectedly loud.
// A level that is missing or invalid falls back to its default.
const mixerVolumeSchema = (defaultVolume: number) =>
  z.number().min(0).max(100).catch(defaultVolume);
export const mixerLevelsSchema = z.object({
  announcement: mixerVolumeSchema(40),
  cue: mixerVolumeSchema(100),
  cueCount: mixerVolumeSchema(100),
  metronome: mixerVolumeSchema(70),
  songCount: mixerVolumeSchema(40),
  spotify: mixerVolumeSchema(50),
  youtube: mixerVolumeSchema(50),
});
export type MixerLevels = z.infer<typeof mixerLevelsSchema>;
export type MixerChannel = keyof MixerLevels;
// The levels are stored together as JSON, so they are part of the settings of a backup
export const mixerSchema = z.string();
export const parseMixer = (value: unknown): MixerLevels => {
  try {
    return mixerLevelsSchema.parse(typeof value === 'string' ? JSON.parse(value) : {});
  } catch {
    return mixerLevelsSchema.parse({});
  }
};
export const localeSchema = z.string().default('en-US');
export const themeSchema = z.string().default('emerald');
export const activeSetlistIdSchema = z.string();
export const hasSeenWelcomeSchema = z.boolean().default(false);
const cueOffsetBeatsValueSchema = z.number().int().min(-8).max(0);
export const cueOffsetBeatsSchema = cueOffsetBeatsValueSchema.default(0);
export const ttsVoiceSchema = z.string();
export const showMidiEventLogPanelSchema = z.boolean().default(false);
export const hideEmptyTabsSchema = z.boolean().default(false);
export const showDrawingToolsSchema = z.boolean().default(false);
export const LYRICS_ZOOM_RANGE = { max: 2, min: 0.75 } as const;
export const SHEET_MUSIC_ZOOM_RANGE = { max: 1.5, min: 0.25 } as const;
export const lyricsZoomSchema = z
  .number()
  .min(LYRICS_ZOOM_RANGE.min)
  .max(LYRICS_ZOOM_RANGE.max)
  .default(1);
export const sheetMusicZoomSchema = z
  .number()
  .min(SHEET_MUSIC_ZOOM_RANGE.min)
  .max(SHEET_MUSIC_ZOOM_RANGE.max)
  .default(1);

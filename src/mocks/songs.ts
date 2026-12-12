import type { MidiEvent, Song, SongTable } from '../types';

export const createMidiEvent = (overrides: Partial<MidiEvent> = {}): MidiEvent => ({
  events: [
    {
      instrumentId: '0',
      programChange: 1,
    },
  ],
  id: '1',
  label: 'Piano',
  ...overrides,
});

export const createMidiEvents = (): MidiEvent[] => [
  createMidiEvent(),
  createMidiEvent({
    events: [
      {
        instrumentId: '0',
        programChange: 5,
      },
    ],
    id: '2',
    label: 'EP',
  }),
  createMidiEvent({
    events: [
      {
        instrumentId: '0',
        programChange: 12,
      },
    ],
    id: '3',
    label: 'Organ',
  }),
];

export const createSong = (overrides: Partial<Song> = {}): Song => ({
  artist: 'Queen',
  bpm: 72,
  canvasPaths: [],
  duration: 355,
  id: '0',
  key: 'Bb',
  lyrics: createLyrics(),
  midiEvents: createMidiEvents(),
  notes: 'Do not play too fast',
  sheetMusicFilename: 'bohemian_rhapsody.pdf',
  spotifyId: 'abc123',
  timeSignature: '4/4',
  title: 'Bohemian Rhapsody',
  transpose: 0,
  ...overrides,
});

export const createSongs = (): Song[] => [
  createSong(),
  createSong({
    artist: 'Earth, Wind & Fire',
    bpm: 126,
    duration: 215,
    id: '1',
    key: 'Ab',
    title: 'September',
  }),
  createSong({
    artist: 'Stevie Wonder',
    bpm: 100,
    duration: 267,
    id: '2',
    key: 'Ebm',
    title: 'Superstition',
  }),
  createSong({
    artist: 'Michael Jackson',
    bpm: 117,
    duration: 294,
    id: '3',
    key: 'F#m',
    title: 'Billie Jean',
  }),
  createSong({
    artist: 'Journey',
    bpm: 119,
    duration: 251,
    id: '4',
    key: 'E',
    title: "Don't Stop Believin'",
  }),
  createSong({
    artist: 'Fleetwood Mac',
    bpm: 120,
    duration: 268,
    id: '5',
    key: 'F',
    title: 'Dreams',
  }),
  createSong({
    artist: 'Aretha Franklin',
    bpm: 115,
    duration: 152,
    id: '6',
    key: 'C',
    title: 'Respect',
  }),
  createSong({
    artist: 'Billy Joel',
    bpm: 90,
    duration: 339,
    id: '7',
    key: 'C',
    timeSignature: '3/4',
    title: 'Piano Man',
  }),
  createSong({
    artist: 'The Beatles',
    bpm: 76,
    duration: 230,
    id: '8',
    key: 'C',
    title: 'Let It Be',
  }),
  createSong({
    artist: 'Prince',
    bpm: 63,
    duration: 522,
    id: '9',
    title: 'Purple Rain',
  }),
];

export const createSongTable = (overrides: Partial<SongTable> = {}): SongTable => {
  const { id, canvasPaths, events, lyricsCanvasPaths, midiEvents, textNotesCanvasPaths, ...table } =
    createSong();
  return {
    ...table,
    canvasPaths: canvasPaths ? JSON.stringify(canvasPaths) : undefined,
    events: events ? JSON.stringify(events) : undefined,
    lyricsCanvasPaths: lyricsCanvasPaths ? JSON.stringify(lyricsCanvasPaths) : undefined,
    midiEvents: midiEvents ? JSON.stringify(midiEvents) : undefined,
    textNotesCanvasPaths: textNotesCanvasPaths ? JSON.stringify(textNotesCanvasPaths) : undefined,
    ...overrides,
  };
};

export const createSongsTable = (): SongTable[] =>
  createSongs().map(
    ({
      id,
      canvasPaths,
      events,
      lyricsCanvasPaths,
      midiEvents,
      textNotesCanvasPaths,
      ...table
    }) => ({
      ...table,
      canvasPaths: canvasPaths ? JSON.stringify(canvasPaths) : undefined,
      events: events ? JSON.stringify(events) : undefined,
      lyricsCanvasPaths: lyricsCanvasPaths ? JSON.stringify(lyricsCanvasPaths) : undefined,
      midiEvents: midiEvents ? JSON.stringify(midiEvents) : undefined,
      textNotesCanvasPaths: textNotesCanvasPaths ? JSON.stringify(textNotesCanvasPaths) : undefined,
    }),
  );

export const createLyrics = (): string => `[Intro]
 
Gm7                    C7      Gm7  C7    Gm7  C7
Is this the real life? Is this just fan - ta - sy?
F7          Cm7    F7          Bb        Cm7  Bb  F7   Bb
Caught in a land - slide, no escape from re - a - li - ty.
Gm7                  Bb7                 Eb
Open your eyes, look up to the skies and see.
Cm7                   F7
I'm just a poor boy, I need no sympathy, because I'm
B    Bb    A    Bb  B      Bb    A      Bb
easy come, easy go, little high, little low.
Eb          Bb/D       C#dim7         F7/C             Bb
Any way the wind blows doesn't really matter to me, to me.
 
 
[Verse 1]
 
Bb           Gm                  Cm
Mama,   just killed a man, put a gun against his head,
          Cm7               F7
pulled my trigger, now he's dead.
Bb               Gm              Cm
Mama,   life had just begun, but now I've gone and
Eb/Cb     Eb/Bb  Am7-5   Abmaj7  Eb/G
thrown it all    away.
 
 
[Chorus]
 
Eb    Bb/D  Cm          Fm           Eaug Ab/Eb  Dm7-5
Mama, ooh_______ didn't mean to make you  cry.
   Bb7                            Eb            Bb/D      Cm
If I'm not back again this time tomorrow, carry on, carry on
      Abm            Eb          Ab  Eb  Ebdim  Fm7  Bb
as if nothing really matters.
 
 
[Verse 2]
 
Bb             Gm                   Cm
Too late,   my time has come, sends shivers down my spine,
       Cm7            F7
body's aching all the time.
Bb                      Gm               Cm
Goodbye everybody, I've got to go, gotta leave you all
  Eb/Cb    Eb/Bb Am7-5     Abmaj7  Eb/G
Behind and fa - ace the truth.
 
 
[Chorus]
 
Eb    Bb/D  Cm    Fm         Eaug Ab/Eb  Dm7-5
Mama, ooh_______  I don't wanna die,
  Bb7
I sometimes wish I'd never been born at all
 
 
[Solo]
 
Eb  Bb/D  Cm  Fm Eaug Ab/Eb Dm7-5  Bb7
Eb  Bb/D  Cm  Fm Eaug Ab/Eb Dm7-5
Db Db/C Db/Cb Db/Bb
 
 
[Opera]
 
A     D A     Adim   A     D    A    Adim
      I see a little silhouetto of a man.
A     D      A     D      A        Adim   A  D  A
Scaramouche, Scaramouche, will you do the Fandango?
Db/Ab           Ab7        C/G        E7          A
Thunderbolt and lightning, very, very fright'ning me.
N.C.
Gallileo, Gallileo, Gallileo, Gallileo - Gallileo Figaro, Magnifico-oh-oh-oh-oh...
 
B   Bb     A    Bb   B    Bb   A     Bb
I'm just a poor boy, no - body loves me.
Ab/Eb Eb     Ebdim Eb  Ab/Eb  Eb   Ebdim     Eb
He's  just a poor  boy from a poor fam - i - ly.
Ab            Eb/G           F7       Bb
Spare him his life from this monstrosity.
Ab  Eb/G  F#dim  Fm7
 
B    Bb    A    Bb  B        Bb     A    Bb    Eb    Bb
Easy come, easy go, will you let me go?  Bis - mil - lah!
Eb  Bb      Eb/Bb  Bb7  Eb/Bb Bb    Eb
No, we will not    let  you   go. - Let him go!  Bismillah!
Eb
We will not let you go. - Let him go!  Bismillah!  We will not let you go. - Let me go.
Eb
Will not let you go. - Let me go.  Will not let you go. - Let me go.
 
F#7
Oh-oh-oh-oh...
 
Bm  A7  D   Db7 Gb7 Bb7 Eb  N.C.
No, no, no, no, no, no, no. Oh, mamma mia, mamma mia,
Eb    Ab/Eb  Eb  Ddim  Cm7  Bb7    Eb  Ab        D7         Gm       Bb7
Mamma mi  -  a,  let   me   go.  Beelzebub has a devil put aside for me,
Bb7
for me, for meeeeee!
 
 
[Interlude]
 
| Eb  | Eb  | Eb  | F   |

Bb                                   Eb         Bb     Db
   So you think you can stone me and spit in my eye.
Bb                                  Eb7         Ab
   So you think you can love me and leave me to die.
Fm     Bb     Fm                      Bb
Oh,    baby,     can't do this to me, baby.
Fm             Bb   Fm             Bb          Eb
Just gotta get out, just gotta get right outta here.
 
| (Eb) | Eb  | Eb  | F  |
| Gb Ab A | B7  | Ab7 | Bb7 ...
 
 
[Outro]
 
Eb    Bb/D    Cm   Bdim7 Cm    Bdim7 Cm   Bb7  Eb  D   Gm   Ab   Eb
Ooh______________  Ooh   yeah, ooh   yeah
Cm             Gm       Cm         Gm
Nothing really matters, anyone can see.
Cm             Abm      Ab/Bb                     Eb
Nothing really matters, nothing really matters to me.
 
Eb  Ab  Eb  Ebdim7
Bb/D  Bbm/Db  C7  C7-9  C7  F
 
Bb  F       Abdim Gm7    F
Any way the wind  blows.`;

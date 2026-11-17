# BandBuddy

<div align="center">
  <img src="public/logo.svg" alt="BandBuddy Logo" width="240" height="64">
</div>

A musician companion app for managing songs, setlists, and MIDI instruments. Built to help musicians organize their repertoire and control MIDI instruments during live performances.

## Features

### Core Features

- **Song Library** - Manage your songs with details like key, BPM, time signature, lyrics, and custom notes
- **Setlist Management** - Create and organize setlists for performances with songs, sets, and breaks
- **MIDI Integration** - Configure MIDI instruments and send program change messages
- **Program Names** - Define custom names for MIDI programs for easier program selection
- **Active Setlist** - Navigate through your current setlist during performances with lyrics and MIDI controls

### Import/Export

- **Data Portability** - Import and export your entire library (songs, setlists, instruments) as JSON
- **Spotify Integration** - Import playlists from Spotify to quickly build your song library
- **Spotify Player** - Play the current song from Spotify on the song page, in the browser or by controlling the Spotify app on your phone ([details](src/active-setlist/song-detail/spotify-player/README.md))
- **Share with band members** - Easily sync your data across devices or share with your band

### Additional Features

- **PWA Support** - Install as a Progressive Web App for offline access during gigs
- **Search & Sort** - Quickly find songs in your library with search and multiple sorting options
- **Custom Themes** - Choose from multiple color themes to match your style
- **Responsive Design** - Works seamlessly on desktop, tablet, and mobile devices

### Audio levels

Volume sliders use a calibrated range: Spotify and YouTube at 100% send 50% volume to their
players, while metronome and cue/pre-count output is unchanged. This provides an approximate
balance, not track-by-track loudness normalization. New metronome and cue/pre-count settings
default to 100%; saved levels, including mute, are preserved.

The music ceiling applies to initialization, slider changes, mute/unmute and playback commands.
Spotify remote playback sets the device volume before playing and will not start if that fails
or the device reports that volume control is unsupported. External Spotify controls can still
change its volume independently.

These are relative software levels, not a hearing-safety limiter. Track loudness, speech voices,
device/system volume, MIDI instruments and external amplifiers still affect actual sound pressure.
Check the hardware output level before playing through headphones or a PA.

## Privacy & Data

- **No account required** - Start using the app immediately without sign-up
- **Privacy-first** - No data collection, analytics, or tracking
- **Local storage** - All your data stays on your device using browser localStorage

## Tech

- Vite + TypeScript + React
- React Hook Form for form management
- TinyBase for state management with localStorage persistence
- Tailwind CSS 4 (dark mode only)
- Web MIDI API for MIDI device control
- Spotify Web API SDK for playlist import and Spotify Web Playback SDK for playing songs

import { useCallback, useEffect, useRef, useState } from 'react';
import type { Output } from 'webmidi';

import { registerOutboundMidiMessage } from '../midi/midiEventLogBus';
import { buildSongMap, findSegmentByMeasure } from '../song-events/songMap';
import { createSongTransport, CUE_LEAD_MS, POLL_INTERVAL_MS } from '../song-events/songTransport';
import type {
  ClickAccent,
  SongTransport,
  SongTransportOptions,
  TransportOutput,
} from '../song-events/songTransport';
import type { SongEvent } from '../types';
import type { MidiNoteEvent } from '../vendor/signal-player';
import { loadPreCountBuffers } from './preCount';
import type { PreCountWord } from './preCount';

export interface UseSequencerTransportProps {
  /** Beats to shift cues by, negative to speak them earlier than their configured position */
  cueOffsetBeats?: number;
  /** BPM (beats per minute) at the start of the song */
  bpm: number;
  /** Tempo changes, time signature changes and cues of the song */
  events?: SongEvent[];
  /** Time signature at the start of the song (e.g., "4/4") */
  timeSignature?: string;
  /** Position to start playing from, after the pre count. Defaults to the start of the song */
  startPosition?: { beat?: number; measure: number };
  /**
   * Panic mode, for when the band is out of sync with the song: only the metronome goes on, in the
   * tempo and time signature of the moment, with no cues, spoken count-ins or tempo changes. Reset
   * it by stopping playback.
   */
  isPanicked?: boolean;
  /** Whether playback is running */
  isRunning: boolean;
  /** MIDI output device to send clicks to */
  midiOutput?: Output;
  /** MIDI channel (1-16, default 10 for drums) */
  midiChannel?: number;
  /** MIDI note number for clicks (default 36 = kick drum) */
  midiNote?: number;
  /** Metronome volume (0-100, default 100) */
  metronomeVolume?: number;
  /** Volume (0-100) of the spoken count-ins during the song */
  cueCountVolume?: number;
  /** Volume (0-100) of the cues, which are spoken by `onCue` */
  cueVolume?: number;
  /**
   * Volume (0-100) of the spoken pre count before the song. The song only has a pre count and
   * cues when at least one of the spoken volumes is above 0.
   */
  songCountVolume?: number;
  /** Callback when beat changes */
  onBeatChange?: (beat: number, measure: number) => void;
  /** Callback to speak the text of a cue, called slightly before the cue's beat */
  onCue?: (text: string) => void;
}

export interface UseSequencerTransportResult {
  /** Current beat (1-based within measure) */
  currentBeat: number;
  /** Current measure (1-based) */
  currentMeasure: number;
}

// Click timbre modeled after a reference metronome sample: a very short, ~1.1 kHz tone with a
// 3rd harmonic (-13.5 dB). The accent is a higher (~1.57 kHz) and even shorter click.
const CLICK_PARTIALS = [
  { level: 1, ratio: 1 },
  { level: 0.21, ratio: 3 },
];
const CLICK_SOUNDS = {
  downbeat: { duration: 0.012, frequency: 1574 },
  regular: { duration: 0.02, frequency: 1100 },
  secondary: { duration: 0.016, frequency: 1330 },
};
const DEFAULT_MIDI_CHANNEL = 10; // Channel 10 = drums in MIDI
const DEFAULT_MIDI_NOTE = 36; // Kick drum
const DOWNBEAT_VELOCITY = 127;
const SECONDARY_ACCENT_VELOCITY = 108;
const REGULAR_BEAT_VELOCITY = 90;
const SUBDIVISION_VELOCITY = 32;
const CLICK_VELOCITIES: Record<ClickAccent, number> = {
  downbeat: DOWNBEAT_VELOCITY,
  regular: REGULAR_BEAT_VELOCITY,
  secondary: SECONDARY_ACCENT_VELOCITY,
  subdivision: SUBDIVISION_VELOCITY,
};
// Events closer than this are played right away instead of through a timeout
const IMMEDIATE_THRESHOLD_MS = 10;

/**
 * Metronome playback: clicks (audio and MIDI), the spoken count-in and cues of a song, including
 * its tempo and time signature changes. The timing is done by createSongTransport, this hook
 * plays what it schedules.
 */
export function useSequencerTransport({
  bpm,
  cueCountVolume = 0,
  cueOffsetBeats = 0,
  cueVolume = 0,
  events,
  isPanicked = false,
  isRunning,
  midiChannel = DEFAULT_MIDI_CHANNEL,
  midiNote = DEFAULT_MIDI_NOTE,
  metronomeVolume = 100,
  midiOutput,
  songCountVolume = 0,
  startPosition,
  timeSignature,
  onBeatChange,
  onCue,
}: UseSequencerTransportProps): UseSequencerTransportResult {
  const pendingTimeoutsRef = useRef<number[]>([]);
  const audioContextRef = useRef<AudioContext | null>(null);
  const preCountBuffersRef = useRef<Record<PreCountWord, AudioBuffer> | null>(null);
  const transportRef = useRef<SongTransport | null>(null);
  // The BPM the running transport was built with, and the last beat it handed over
  const runBpmRef = useRef(0);
  const lastBeatRef = useRef<{ beat: number; measure: number; timestamp: number } | null>(null);
  const [currentBeat, setCurrentBeat] = useState(0);
  const [currentMeasure, setCurrentMeasure] = useState(0);

  // Validate and clamp parameters
  const safeBpm = Math.max(1, Math.min(300, Math.round(bpm)));
  const safeChannel = Math.max(1, Math.min(16, Math.round(midiChannel)));
  const safeNote = Math.max(0, Math.min(127, Math.round(midiNote)));
  const safeVolume = Math.max(0, Math.min(100, Math.round(metronomeVolume)));
  const toSafeVolume = (volume: number) => Math.max(0, Math.min(100, Math.round(volume)));
  const safeCueCountVolume = toSafeVolume(cueCountVolume);
  const safeCueVolume = toSafeVolume(cueVolume);
  const safeSongCountVolume = toSafeVolume(songCountVolume);
  const isSpokenEnabled = safeCueCountVolume + safeCueVolume + safeSongCountVolume > 0;
  const isPreCountEnabled = safeSongCountVolume > 0;

  const clearPendingTimeouts = useCallback(() => {
    for (const timeoutId of pendingTimeoutsRef.current) {
      clearTimeout(timeoutId);
    }
    pendingTimeoutsRef.current = [];
  }, []);

  const runAfter = useCallback((callback: () => void, delayMs: number) => {
    if (delayMs < IMMEDIATE_THRESHOLD_MS) {
      callback();
      return;
    }

    const timeoutId = window.setTimeout(() => {
      pendingTimeoutsRef.current = pendingTimeoutsRef.current.filter(
        (scheduledTimeoutId) => scheduledTimeoutId !== timeoutId,
      );
      callback();
    }, delayMs);

    pendingTimeoutsRef.current.push(timeoutId);
  }, []);

  const playPreCountWord = useCallback(
    (word: PreCountWord, delayMs: number, source: 'cue' | 'song', isAccented?: boolean) => {
      const buffer = preCountBuffersRef.current?.[word];
      const ctx = audioContextRef.current;
      const volume = source === 'cue' ? safeCueCountVolume : safeSongCountVolume;
      if (!buffer || !ctx || volume <= 0) {
        return;
      }

      try {
        const source = ctx.createBufferSource();
        const gain = ctx.createGain();
        source.buffer = buffer;
        gain.gain.value = (volume / 100) * (isAccented === false ? 0.6 : 1);
        source.connect(gain);
        gain.connect(ctx.destination);
        source.start(ctx.currentTime + delayMs / 1000);
      } catch (error) {
        console.error('Failed to play pre count word', { error });
      }
    },
    [safeCueCountVolume, safeSongCountVolume],
  );

  // Send MIDI note event and play audio click
  const sendMidiNote = useCallback(
    (event: MidiNoteEvent, isCompound: boolean) => {
      // Play audio click using Web Audio API
      if (!audioContextRef.current) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }

      const ctx = audioContextRef.current;

      const playAudioClick = () => {
        try {
          const volumeFactor = safeVolume / 100;
          if (volumeFactor <= 0) {
            return;
          }

          const now = ctx.currentTime;
          const gain = ctx.createGain();

          const { duration, frequency } =
            event.velocity >= DOWNBEAT_VELOCITY
              ? CLICK_SOUNDS.downbeat
              : event.velocity >= SECONDARY_ACCENT_VELOCITY
                ? CLICK_SOUNDS.secondary
                : CLICK_SOUNDS.regular;

          // Envelope: instant attack, linear decay to silence
          const accentVolume = isCompound ? event.velocity / DOWNBEAT_VELOCITY : 1;
          gain.gain.setValueAtTime(0.3 * volumeFactor * accentVolume, now);
          gain.gain.linearRampToValueAtTime(0, now + duration);
          gain.connect(ctx.destination);

          for (const { level, ratio } of CLICK_PARTIALS) {
            const osc = ctx.createOscillator();
            const partialGain = ctx.createGain();
            osc.type = 'sine';
            osc.frequency.value = frequency * ratio;
            partialGain.gain.value = level;
            osc.connect(partialGain);
            partialGain.connect(gain);
            osc.start(now);
            osc.stop(now + duration);
          }
        } catch (error) {
          console.error('Failed to play audio click', { error });
        }
      };

      if (ctx.state === 'suspended') {
        void ctx
          .resume()
          .then(() => {
            playAudioClick();
          })
          .catch((error: unknown) => {
            console.error('Failed to resume audio context', { error });
          });
      } else {
        playAudioClick();
      }

      // Send MIDI note event (if device available)
      if (!midiOutput) return;

      try {
        const noteOnData = [0x90 + (event.channel - 1), event.note, event.velocity];

        // Send note on with attack (velocity is deprecated)
        midiOutput.sendNoteOn(event.note, {
          attack: (event.velocity / 127) * (safeVolume / 100), // 0-1 range
          channels: event.channel,
          time: performance.now() / 1000,
        });
        registerOutboundMidiMessage({
          channels: [event.channel],
          data: noteOnData,
          deviceId: midiOutput.id,
          deviceName: midiOutput.name,
          emitLogEntry: false,
          source: 'sequencer',
          type: 'noteOn',
          value: event.note,
        });

        // Schedule note off
        if (event.duration) {
          const noteOffData = [0x80 + (event.channel - 1), event.note, 0];
          const noteOffTime = (performance.now() + event.duration) / 1000;
          midiOutput.sendNoteOff(event.note, {
            channels: event.channel,
            time: noteOffTime,
          });
          registerOutboundMidiMessage({
            channels: [event.channel],
            data: noteOffData,
            deviceId: midiOutput.id,
            deviceName: midiOutput.name,
            emitLogEntry: false,
            source: 'sequencer',
            timestamp: Date.now() + event.duration,
            type: 'noteOff',
            value: event.note,
          });
        }
      } catch (error) {
        console.error('Failed to send MIDI note', { error, event });
      }
    },
    [midiOutput, safeVolume],
  );

  const playClick = useCallback(
    (accent: ClickAccent, isCompound = false) => {
      sendMidiNote(
        {
          channel: safeChannel,
          duration: 50,
          note: safeNote,
          tick: 0,
          type: 'note',
          velocity: CLICK_VELOCITIES[accent],
        },
        isCompound,
      );
    },
    [safeChannel, safeNote, sendMidiNote],
  );

  // The playback loop lives as long as a run does, so it reads the latest props through a ref.
  // Settings that only apply when a run starts aren't picked up while running. The tempo is the
  // exception, it is applied to the running transport by a separate effect.
  const latestRef = useRef({
    bpm: safeBpm,
    cueOffsetBeats,
    cueVolume: safeCueVolume,
    events,
    isPanicked,
    isPreCountEnabled,
    isSpokenEnabled,
    onBeatChange,
    onCue,
    playClick,
    playPreCountWord,
    startPosition,
    timeSignature,
  });
  latestRef.current = {
    bpm: safeBpm,
    cueOffsetBeats,
    cueVolume: safeCueVolume,
    events,
    isPanicked,
    isPreCountEnabled,
    isSpokenEnabled,
    onBeatChange,
    onCue,
    playClick,
    playPreCountWord,
    startPosition,
    timeSignature,
  };

  const createTransport = useCallback(
    ({ startPosition, startWall }: Pick<SongTransportOptions, 'startPosition' | 'startWall'>) => {
      const latest = latestRef.current;
      // The spoken parts are fixed when playback starts so toggling them mid-song has no effect
      return createSongTransport({
        cueOffsetBeats: latest.cueOffsetBeats,
        events: latest.events,
        // A transport that continues a run has no pre count
        isPreCountEnabled: latest.isPreCountEnabled && !lastBeatRef.current,
        isSpokenEnabled: latest.isSpokenEnabled,
        map: buildSongMap({
          bpm: latest.bpm,
          events: latest.events,
          timeSignature: latest.timeSignature,
        }),
        startPosition: startPosition ?? latest.startPosition,
        startWall,
      });
    },
    [],
  );

  const handleOutput = useCallback(
    (output: TransportOutput) => {
      const delayMs = Math.max(0, output.timestamp - performance.now());

      switch (output.type) {
        case 'click': {
          runAfter(() => latestRef.current.playClick(output.accent, output.isCompound), delayMs);

          if (output.position) {
            const { beat, measure } = output.position;
            lastBeatRef.current = { beat, measure, timestamp: output.timestamp };
            setCurrentMeasure(measure);
            setCurrentBeat(beat);
            latestRef.current.onBeatChange?.(beat, measure);
          }
          break;
        }
        case 'countWord':
          // Panic mode silences the count-ins of the song, not the pre count that started it
          if (output.source === 'song' || !latestRef.current.isPanicked) {
            latestRef.current.playPreCountWord(
              output.word,
              delayMs,
              output.source,
              output.isAccented,
            );
          }
          break;
        case 'cue':
          if (latestRef.current.cueVolume > 0 && !latestRef.current.isPanicked) {
            runAfter(() => {
              // A cue that was handed over just before panic mode started is dropped too
              if (!latestRef.current.isPanicked) {
                latestRef.current.onCue?.(output.text);
              }
            }, delayMs - CUE_LEAD_MS);
          }
          break;
      }
    },
    [runAfter],
  );

  useEffect(() => {
    if (!isSpokenEnabled) {
      return;
    }

    if (!audioContextRef.current) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    loadPreCountBuffers(audioContextRef.current)
      .then((buffers) => {
        preCountBuffersRef.current = buffers;
      })
      .catch((error: unknown) => {
        console.error('Failed to load pre count samples', { error });
      });
  }, [isSpokenEnabled]);

  // One run of the metronome, from start to stop
  useEffect(() => {
    if (!isRunning) {
      setCurrentBeat(0);
      setCurrentMeasure(0);
      return;
    }

    const transport = createTransport({ startWall: performance.now() });
    transportRef.current = transport;
    runBpmRef.current = latestRef.current.bpm;

    const poll = () => {
      try {
        for (const output of transportRef.current?.poll(performance.now()) ?? []) {
          handleOutput(output);
        }
      } catch (error) {
        console.error('Sequencer timer error', error);
      }
    };

    poll();
    const intervalId = window.setInterval(poll, POLL_INTERVAL_MS);

    return () => {
      clearInterval(intervalId);
      clearPendingTimeouts();
      lastBeatRef.current = null;
      transportRef.current = null;
    };
  }, [clearPendingTimeouts, createTransport, handleOutput, isRunning]);

  // A changed BPM takes effect immediately: the transport continues on the beat after the last one
  // in the new tempo. Clicks that were already handed over keep playing.
  useEffect(() => {
    const lastBeat = lastBeatRef.current;
    if (!isRunning || !transportRef.current || !lastBeat || runBpmRef.current === safeBpm) {
      return;
    }

    const { events, timeSignature } = latestRef.current;
    const oldMap = buildSongMap({ bpm: runBpmRef.current, events, timeSignature });
    const newMap = buildSongMap({ bpm: safeBpm, events, timeSignature });
    const oldSegment = findSegmentByMeasure(oldMap, lastBeat.measure);
    const segment = findSegmentByMeasure(newMap, lastBeat.measure);
    runBpmRef.current = safeBpm;

    // The song is in a part with its own tempo, which the BPM of the song doesn't change
    if (oldSegment.bpm === segment.bpm) {
      return;
    }

    const isLastBeatOfMeasure = lastBeat.beat >= segment.beatsPerMeasure;
    const transport = createTransport({
      startPosition: {
        beat: isLastBeatOfMeasure ? 1 : lastBeat.beat + 1,
        measure: isLastBeatOfMeasure ? lastBeat.measure + 1 : lastBeat.measure,
      },
      startWall: Math.max(performance.now(), lastBeat.timestamp + 60_000 / segment.bpm),
    });
    if (latestRef.current.isPanicked) {
      transport.panic();
    }
    transportRef.current = transport;
  }, [createTransport, currentMeasure, isRunning, safeBpm]);

  useEffect(() => {
    if (isPanicked) {
      transportRef.current?.panic();
    }
  }, [isPanicked]);

  // Initialize audio context
  useEffect(() => {
    if (!audioContextRef.current) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      audioContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
    }

    const resumeAudioContext = () => {
      if (audioContextRef.current && audioContextRef.current.state === 'suspended') {
        void audioContextRef.current.resume();
      }
    };

    document.addEventListener('click', resumeAudioContext);

    return () => {
      document.removeEventListener('click', resumeAudioContext);
    };
  }, []);

  // Cleanup on unmount
  useEffect(() => clearPendingTimeouts, [clearPendingTimeouts]);

  return {
    currentBeat,
    currentMeasure,
  };
}

import { useEffect } from 'react';

type MidiClockOutput = {
  sendClock: (options?: { time?: number | string }) => unknown;
};

type UseMidiClockParams = {
  bpm?: number;
  isEnabled: boolean;
  outputs: MidiClockOutput[];
};

// MIDI has no "set tempo" message: the tempo is derived by the receiver from the spacing of
// 24 clock messages per quarter note.
const CLOCKS_PER_QUARTER_NOTE = 24;
const LOOKAHEAD_MS = 100;
const SCHEDULE_INTERVAL_MS = 25;

// Streams MIDI clock messages at the given BPM while enabled. Messages are scheduled slightly ahead
// with timestamps, so the timing stays steady despite the jitter of JavaScript timers.
export const useMidiClock = ({ bpm, isEnabled, outputs }: UseMidiClockParams) => {
  useEffect(() => {
    if (!isEnabled || !bpm || bpm <= 0 || outputs.length === 0) {
      return;
    }

    const clockIntervalMs = 60000 / (bpm * CLOCKS_PER_QUARTER_NOTE);
    let nextClockTime = performance.now();

    const scheduleClocks = () => {
      const scheduleUntil = performance.now() + LOOKAHEAD_MS;
      while (nextClockTime < scheduleUntil) {
        outputs.forEach((output) => output.sendClock({ time: nextClockTime }));
        nextClockTime += clockIntervalMs;
      }
    };

    scheduleClocks();
    const intervalId = window.setInterval(scheduleClocks, SCHEDULE_INTERVAL_MS);

    return () => window.clearInterval(intervalId);
  }, [bpm, isEnabled, outputs]);
};

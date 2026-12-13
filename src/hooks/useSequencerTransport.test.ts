import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import {
  createCueEvent,
  createTempoChangeEvent,
  createTimeSignatureChangeEvent,
} from '../mocks/songEvents';
import { CUE_LEAD_MS } from '../song-events/songTransport';
import { useSequencerTransport } from './useSequencerTransport';
import type { UseSequencerTransportProps } from './useSequencerTransport';

// Browser audio isn't available in jsdom
const gainValues: { value: number }[] = [];
const clickAmplitudes: number[] = [];

class AudioContextStub {
  currentTime = 0;
  destination = {};
  state = 'running';
  createBufferSource = () => ({ buffer: null, connect: vi.fn(), start: vi.fn() });
  createGain = () => {
    const gain = {
      linearRampToValueAtTime: vi.fn(),
      setValueAtTime: vi.fn((value: number) => clickAmplitudes.push(value)),
      value: 1,
    };
    gainValues.push(gain);
    return { connect: vi.fn(), gain };
  };
  createOscillator = () => ({
    connect: vi.fn(),
    frequency: { value: 0 },
    start: vi.fn(),
    stop: vi.fn(),
    type: 'sine',
  });
  decodeAudioData = () => Promise.resolve({});
  resume = () => Promise.resolve();
}

describe('useSequencerTransport', () => {
  const onBeatChange = vi.fn();
  const onCue = vi.fn();

  const renderTransport = (props: Partial<UseSequencerTransportProps> = {}) =>
    renderHook(
      (hookProps: Partial<UseSequencerTransportProps>) =>
        useSequencerTransport({
          bpm: 120,
          isRunning: true,
          metronomeVolume: 0,
          onBeatChange,
          onCue,
          timeSignature: '4/4',
          ...hookProps,
        }),
      { initialProps: props },
    );

  const advance = (ms: number) => {
    act(() => {
      vi.advanceTimersByTime(ms);
    });
  };

  beforeEach(() => {
    vi.useFakeTimers();
    vi.stubGlobal('AudioContext', AudioContextStub);
    vi.stubGlobal(
      'fetch',
      vi.fn(() => Promise.resolve({ arrayBuffer: () => Promise.resolve(new ArrayBuffer(0)) })),
    );
    onBeatChange.mockClear();
    onCue.mockClear();
    gainValues.length = 0;
    clickAmplitudes.length = 0;
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('reports the beats of a song', () => {
    renderTransport();
    advance(2100);

    expect(onBeatChange.mock.calls).toEqual([
      [1, 1],
      [2, 1],
      [3, 1],
      [4, 1],
      [1, 2],
    ]);
  });

  it('continues in the new tempo when the BPM changes during playback', () => {
    const { rerender } = renderTransport();
    advance(2100);
    onBeatChange.mockClear();

    rerender({ bpm: 60, isRunning: true });
    advance(850);
    expect(onBeatChange).not.toHaveBeenCalled();

    advance(150);
    expect(onBeatChange.mock.calls).toEqual([[2, 2]]);

    advance(1000);
    expect(onBeatChange.mock.calls).toEqual([
      [2, 2],
      [3, 2],
    ]);
  });

  it('reports compound beats without reporting their metronome subdivisions', () => {
    renderTransport({ bpm: 60, timeSignature: '6/8' });
    advance(2100);

    expect(onBeatChange.mock.calls).toEqual([
      [1, 1],
      [2, 1],
      [1, 2],
    ]);
  });

  it('speaks compound count words on the metrical pulses only', async () => {
    const { rerender } = renderTransport({
      bpm: 60,
      isRunning: false,
      songCountVolume: 100,
      timeSignature: '6/8',
    });
    await act(async () => {});

    rerender({ bpm: 60, isRunning: true, songCountVolume: 100, timeSignature: '6/8' });
    advance(3100);

    expect(gainValues).toHaveLength(4);
    expect(gainValues.map(({ value }) => value)).toEqual([1, 1, 1, 1]);
  });

  it('plays compound accents at distinct audio volumes during the song', () => {
    renderTransport({ bpm: 60, metronomeVolume: 100, timeSignature: '6/8' });
    advance(1100);

    expect(clickAmplitudes).toHaveLength(4);
    expect(clickAmplitudes[0]).toBeCloseTo(0.3);
    expect(clickAmplitudes[1]).toBeCloseTo(0.3 * (32 / 127));
    expect(clickAmplitudes[2]).toBeCloseTo(clickAmplitudes[1]);
    expect(clickAmplitudes[3]).toBeCloseTo(0.3 * (108 / 127));
  });

  it('follows tempo and time signature changes', () => {
    const { result } = renderTransport({
      bpm: 60,
      events: [
        createTempoChangeEvent({ bpm: 120, measure: 2 }),
        createTimeSignatureChangeEvent({ measure: 2, timeSignature: '3/4' }),
      ],
    });
    advance(4000 + 1600);

    expect(onBeatChange.mock.calls.slice(3)).toEqual([
      [4, 1],
      [1, 2],
      [2, 2],
      [3, 2],
      [1, 3],
    ]);
    expect(result.current).toEqual({ currentBeat: 1, currentMeasure: 3 });
  });

  it('only counts in and speaks cues when a spoken channel is on', () => {
    renderTransport({ events: [createCueEvent({ text: 'Go' })] });
    advance(6000);

    expect(onCue).not.toHaveBeenCalled();
    // Without a pre count the song starts right away
    expect(onBeatChange.mock.calls[0]).toEqual([1, 1]);
  });

  it('speaks a cue shortly before its beat, after the pre count of two measures', () => {
    renderTransport({
      cueVolume: 50,
      events: [createCueEvent({ measure: 2, text: 'Go' })],
      songCountVolume: 50,
    });

    // The pre count lasts 4 s at 120 BPM in 4/4, and no song beats are reported during it
    advance(4000);
    expect(onCue).not.toHaveBeenCalled();
    expect(onBeatChange).toHaveBeenCalledTimes(1);

    // The cue is one measure (2 s) into the song
    advance(2000 - CUE_LEAD_MS - 100);
    expect(onCue).not.toHaveBeenCalled();

    advance(200);
    expect(onCue).toHaveBeenCalledExactlyOnceWith('Go');
  });

  describe('panic mode', () => {
    const panicProps = {
      cueVolume: 50,
      events: [
        createCueEvent({ measure: 2, text: 'Verse' }),
        createTempoChangeEvent({ bpm: 60, measure: 3 }),
      ],
    };

    it('drops the cues and tempo changes of the song but keeps the clicks going', () => {
      const { rerender, result } = renderTransport(panicProps);
      advance(500);

      rerender({ ...panicProps, isPanicked: true });
      // Measure 2 starts after 2 s, measure 3 after 4 s: at 120 BPM that is where the tempo changes
      advance(3600);

      expect(onCue).not.toHaveBeenCalled();
      expect(result.current).toEqual({ currentBeat: 1, currentMeasure: 3 });

      // The tempo of the song stays 120 BPM, so measure 4 is 2 s later and not 4 s
      advance(2000);
      expect(result.current).toEqual({ currentBeat: 1, currentMeasure: 4 });
    });

    it('drops a cue that was already handed over', () => {
      const { rerender } = renderTransport({
        ...panicProps,
        events: [createCueEvent({ measure: 2, text: 'Verse' })],
      });

      // The cue is handed over 200 ms before its beat at 2 s, and spoken 50 ms later
      advance(1820);
      rerender({
        ...panicProps,
        events: [createCueEvent({ measure: 2, text: 'Verse' })],
        isPanicked: true,
      });
      advance(500);

      expect(onCue).not.toHaveBeenCalled();
    });

    it('stops reporting beats that trigger MIDI buttons when the caller leaves them out', () => {
      const { rerender } = renderTransport(panicProps);
      advance(1100);
      onBeatChange.mockClear();

      rerender({ ...panicProps, isPanicked: true, onBeatChange: undefined });
      advance(2000);

      expect(onBeatChange).not.toHaveBeenCalled();
    });
  });

  it('leaves a cue on the first beat to the caller, as it is spoken before the pre count', () => {
    renderTransport({ cueVolume: 50, events: [createCueEvent({ text: 'Drums only' })] });

    advance(6000);

    expect(onCue).not.toHaveBeenCalled();
  });

  it('speaks compound count words only on the metrical pulses', async () => {
    const { rerender } = renderTransport({
      bpm: 60,
      isRunning: false,
      songCountVolume: 100,
      timeSignature: '6/8',
    });
    await act(async () => {});

    rerender({ bpm: 60, isRunning: true, songCountVolume: 100, timeSignature: '6/8' });
    advance(3100);

    expect(gainValues.map(({ value }) => value)).toEqual([1, 1, 1, 1]);
  });

  it('plays the count words of the song and of a cue at their own volumes', async () => {
    const props = {
      cueCountVolume: 100,
      cueOffsetBeats: -4,
      events: [createCueEvent({ measure: 4, preCount: true })],
      songCountVolume: 40,
    };
    const { rerender } = renderTransport({ ...props, isRunning: false });
    await act(async () => {});

    rerender({ ...props, isRunning: true });
    advance(15000);

    expect(new Set(gainValues.map(({ value }) => value))).toEqual(new Set([0.4, 1]));
  });

  it('stops everything when the run stops', () => {
    const { rerender, result } = renderTransport();
    advance(1100);
    rerender({ isRunning: false });
    onBeatChange.mockClear();
    advance(5000);

    expect(onBeatChange).not.toHaveBeenCalled();
    expect(result.current).toEqual({ currentBeat: 0, currentMeasure: 0 });
  });
});

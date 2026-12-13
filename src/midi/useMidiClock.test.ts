import { renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { useMidiClock } from './useMidiClock';

describe('useMidiClock', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('streams 24 clock messages per quarter note', () => {
    const sendClock = vi.fn();
    renderHook(() => useMidiClock({ bpm: 120, isEnabled: true, outputs: [{ sendClock }] }));

    sendClock.mockClear();
    vi.advanceTimersByTime(1000);

    // 120 BPM = 2 quarter notes per second = 48 clocks per second (plus the lookahead)
    expect(sendClock.mock.calls.length).toBeGreaterThanOrEqual(48);
    expect(sendClock.mock.calls.length).toBeLessThanOrEqual(53);
  });

  it('sends nothing when disabled or without a BPM', () => {
    const sendClock = vi.fn();
    renderHook(() => useMidiClock({ bpm: 120, isEnabled: false, outputs: [{ sendClock }] }));
    renderHook(() => useMidiClock({ isEnabled: true, outputs: [{ sendClock }] }));

    vi.advanceTimersByTime(1000);

    expect(sendClock).not.toHaveBeenCalled();
  });

  it('stops sending on unmount', () => {
    const sendClock = vi.fn();
    const { unmount } = renderHook(() =>
      useMidiClock({ bpm: 120, isEnabled: true, outputs: [{ sendClock }] }),
    );

    unmount();
    sendClock.mockClear();
    vi.advanceTimersByTime(1000);

    expect(sendClock).not.toHaveBeenCalled();
  });
});

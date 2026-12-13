import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WebMidi } from 'webmidi';

import { MIDI_LEARN_COLLECT_WINDOW_MS, useMidiLearn } from './useMidiLearn';

type Listener = (e: { rawData: Uint8Array }) => void;

const { input, listeners } = vi.hoisted(() => {
  const listeners = new Map<string, Listener>();
  const input = {
    addListener: (type: string, listener: Listener) => listeners.set(type, listener),
    id: 'in-1',
    removeListener: (type: string) => listeners.delete(type),
  };
  return { input, listeners };
});

vi.mock('webmidi', () => ({
  WebMidi: {
    addListener: vi.fn(),
    enable: vi.fn(),
    inputs: [input],
    outputs: [],
    removeListener: vi.fn(),
  },
}));

describe('useMidiLearn', () => {
  beforeEach(() => {
    listeners.clear();
    vi.mocked(WebMidi.enable).mockResolvedValue(WebMidi);
  });

  const setup = async () => {
    const onSelect = vi.fn();
    const hook = renderHook(() => useMidiLearn({ deviceIds: ['in-1'], onSelect }));
    await act(async () => Promise.resolve());
    act(() => hook.result.current.start());
    return { ...hook, onSelect };
  };

  const waitForCollectWindow = () =>
    act(
      async () => new Promise((resolve) => setTimeout(resolve, MIDI_LEARN_COLLECT_WINDOW_MS + 50)),
    );

  const send = (type: string, ...bytes: number[]) =>
    act(() => listeners.get(type)?.({ rawData: new Uint8Array(bytes) }));

  it('selects a single received event automatically', async () => {
    const { onSelect, result } = await setup();

    send('programchange', 0xc0, 12);
    await waitForCollectWindow();

    expect(onSelect).toHaveBeenCalledWith({
      deviceId: 'in-1',
      programChange: 12,
      type: 'programChange',
    });
    expect(result.current.status).toBe('idle');
  });

  it('asks to pick when multiple distinct events arrive in quick succession', async () => {
    const { onSelect, result } = await setup();

    send('controlchange', 0xb0, 64, 127);
    send('controlchange', 0xb0, 64, 127);
    send('programchange', 0xc0, 3);
    await waitForCollectWindow();

    expect(onSelect).not.toHaveBeenCalled();
    expect(result.current.status).toBe('choosing');
    expect(result.current.candidates).toEqual([
      { controller: 64, deviceId: 'in-1', type: 'controlChange', value: 127 },
      { deviceId: 'in-1', programChange: 3, type: 'programChange' },
    ]);

    act(() => result.current.select(result.current.candidates[1]));

    expect(onSelect).toHaveBeenCalledWith({
      deviceId: 'in-1',
      programChange: 3,
      type: 'programChange',
    });
    expect(result.current.status).toBe('idle');
  });

  it('stops listening when cancelled', async () => {
    const { onSelect, result } = await setup();

    act(() => result.current.cancel());

    expect(result.current.status).toBe('idle');
    expect(listeners.size).toBe(0);
    expect(onSelect).not.toHaveBeenCalled();
  });
});

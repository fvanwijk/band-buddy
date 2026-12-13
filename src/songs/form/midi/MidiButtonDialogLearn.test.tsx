import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WebMidi } from 'webmidi';

import { MIDI_LEARN_COLLECT_WINDOW_MS } from '../../../midi/useMidiLearn';
import { createInstruments } from '../../../mocks/instruments';
import { MockRouteProvider } from '../../../testUtils';
import { MidiButtonDialog } from './MidiButtonDialog';

type Listener = (e: { rawData: Uint8Array }) => void;

const { input, listeners } = vi.hoisted(() => {
  const listeners = new Map<string, Listener>();
  const input = {
    addListener: (type: string, listener: Listener) => listeners.set(type, listener),
    id: '2',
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

describe('MidiButtonDialog key binding', () => {
  beforeEach(() => {
    listeners.clear();
    vi.mocked(WebMidi.enable).mockResolvedValue(WebMidi);
  });

  const renderComponent = async ({ onClose = vi.fn() }: { onClose?: () => void } = {}) => {
    render(
      <MidiButtonDialog
        instruments={createInstruments()}
        isOpen={true}
        onClose={onClose}
        onSubmit={vi.fn()}
      />,
      { wrapper: MockRouteProvider },
    );
    await act(async () => Promise.resolve());
  };

  const send = (type: string, ...bytes: number[]) =>
    act(() => listeners.get(type)?.({ rawData: new Uint8Array(bytes) }));

  it('fills the row with a single received control change', async () => {
    const user = userEvent.setup();
    await renderComponent();

    await user.click(screen.getByRole('button', { name: 'Key binding' }));
    expect(screen.getByText(/Press a button on Nord Stage 4/)).toBeInTheDocument();

    send('controlchange', 0xb0, 80, 127);
    await act(
      async () => new Promise((resolve) => setTimeout(resolve, MIDI_LEARN_COLLECT_WINDOW_MS + 50)),
    );

    expect(screen.getByLabelText(/CC Value 1/)).toHaveValue(127);
    expect(screen.queryByText(/Press a button on/)).not.toBeInTheDocument();
  });

  it('toggles key binding when clicking the key binding button again', async () => {
    const user = userEvent.setup();
    await renderComponent();

    const button = screen.getByRole('button', { name: 'Key binding' });
    await user.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('status')).toBeInTheDocument();

    await user.click(button);
    expect(button).toHaveAttribute('aria-pressed', 'false');
    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });

  it('cancels key binding on the first Escape and closes the dialog on the second', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    await renderComponent({ onClose });

    await user.click(screen.getByRole('button', { name: 'Key binding' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(onClose).not.toHaveBeenCalled();

    await user.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalledTimes(1);
  });

  it('lets the user pick when several events are received', async () => {
    const user = userEvent.setup();
    await renderComponent();

    await user.click(screen.getByRole('button', { name: 'Key binding' }));
    send('programchange', 0xc0, 5);
    send('controlchange', 0xb0, 80, 127);
    await act(
      async () => new Promise((resolve) => setTimeout(resolve, MIDI_LEARN_COLLECT_WINDOW_MS + 50)),
    );

    expect(screen.getByText('Multiple events received. Pick the one to use:')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Program Change 5' }));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Program 1/ })).toHaveValue('5');
  });
});

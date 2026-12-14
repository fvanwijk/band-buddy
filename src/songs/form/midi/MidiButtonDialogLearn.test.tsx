import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';
import { WebMidi } from 'webmidi';

import { MIDI_LEARN_COLLECT_WINDOW_MS } from '../../../midi/useMidiLearn';
import { createInstrument, createInstruments } from '../../../mocks/instruments';
import { MockRouteProvider } from '../../../testUtils';
import { MidiButtonDialog } from './MidiButtonDialog';

type Listener = (e: { rawData: Uint8Array }) => void;

const { inputs, listeners } = vi.hoisted(() => {
  const listeners = new Map<string, Listener>();
  const createInput = (id: string) => ({
    addListener: (type: string, listener: Listener) => listeners.set(`${id}:${type}`, listener),
    id,
    removeListener: (type: string) => listeners.delete(`${id}:${type}`),
  });
  return { inputs: [createInput('2'), createInput('4')], listeners };
});

vi.mock('webmidi', () => ({
  WebMidi: {
    addListener: vi.fn(),
    enable: vi.fn(),
    inputs,
    outputs: [{ id: '1' }, { id: '3' }],
    removeListener: vi.fn(),
  },
}));

describe('MidiButtonDialog key binding', () => {
  beforeEach(() => {
    listeners.clear();
    vi.mocked(WebMidi).outputs = [{ id: '1' }, { id: '3' }] as typeof WebMidi.outputs;
    vi.mocked(WebMidi.enable).mockResolvedValue(WebMidi);
  });

  const instruments = [
    ...createInstruments().slice(0, 1),
    createInstrument({ id: '1', midiInId: '3', midiOutId: '4', name: 'Yamaha Montage' }),
  ];

  const renderComponent = async ({
    onClose = vi.fn(),
    onSubmit = vi.fn(),
    instruments: inst = instruments,
  }: {
    onClose?: () => void;
    onSubmit?: () => void;
    instruments?: ReturnType<typeof createInstruments>;
  } = {}) => {
    render(
      <MidiButtonDialog instruments={inst} isOpen={true} onClose={onClose} onSubmit={onSubmit} />,
      { wrapper: MockRouteProvider },
    );
    await act(async () => Promise.resolve());
  };

  const waitForCollectWindow = () =>
    act(
      async () => new Promise((resolve) => setTimeout(resolve, MIDI_LEARN_COLLECT_WINDOW_MS + 50)),
    );

  const send = (type: string, ...bytes: number[]) => sendFrom('2', type, ...bytes);

  const sendFrom = (deviceId: string, type: string, ...bytes: number[]) =>
    act(() => listeners.get(`${deviceId}:${type}`)?.({ rawData: new Uint8Array(bytes) }));

  it('fills the row with a single received control change', async () => {
    const user = userEvent.setup();
    await renderComponent();

    await user.click(screen.getByRole('button', { name: 'Key binding' }));
    expect(screen.getByText(/Press a button on an instrument/)).toBeInTheDocument();

    send('controlchange', 0xb0, 80, 127);
    await waitForCollectWindow();

    expect(screen.getByLabelText(/CC Value 1/)).toHaveValue(127);
    expect(screen.queryByText(/Press a button on/)).not.toBeInTheDocument();
  });

  it('shows instrument status and disables key binding when no instrument is online', async () => {
    vi.mocked(WebMidi).outputs = [];
    await renderComponent();

    expect(screen.getByRole('option', { name: '🔴 Nord Stage 4' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Key binding' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Key binding' })).toHaveAttribute(
      'title',
      'Key binding unavailable: no instruments are online',
    );
  });

  it('selects the instrument that sent the event', async () => {
    const user = userEvent.setup();
    await renderComponent();

    expect(screen.getByRole('combobox', { name: /Instrument 1/ })).toHaveValue('0');

    await user.click(screen.getByRole('button', { name: 'Key binding' }));
    sendFrom('4', 'controlchange', 0xb0, 80, 127);
    await waitForCollectWindow();

    expect(screen.getByRole('combobox', { name: /Instrument 1/ })).toHaveValue('1');
    expect(screen.getByLabelText(/CC Value 1/)).toHaveValue(127);
  });

  it('applies a learned program change to the newly selected instrument', async () => {
    const user = userEvent.setup();
    await renderComponent();

    await user.selectOptions(screen.getByRole('combobox', { name: /Instrument 1/ }), '1');
    await user.click(screen.getByRole('button', { name: 'Key binding' }));
    send('programchange', 0xc0, 5);
    await waitForCollectWindow();

    expect(screen.getByRole('combobox', { name: /Instrument 1/ })).toHaveValue('0');
    expect(screen.getByRole('combobox', { name: /Program 1/ })).toHaveValue('5');
  });

  it('submits a learned program that is not in the instrument program list', async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    await renderComponent({
      instruments: [createInstrument({ name: 'Other', programNames: { 0: 'Piano', 1: 'Organ' } })],
      onSubmit,
    });

    await user.type(screen.getByLabelText('Button label*'), 'Learned');
    await user.click(screen.getByRole('button', { name: 'Key binding' }));
    send('programchange', 0xc0, 99);
    await waitForCollectWindow();

    expect(screen.getByRole('combobox', { name: /Program 1/ })).toHaveValue('99');

    await user.click(screen.getByRole('button', { name: 'Add button' }));
    expect(onSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        events: [{ instrumentId: '0', programChange: 99, type: 'programChange' }],
      }),
    );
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
    await waitForCollectWindow();

    expect(screen.getByText('Multiple events received. Pick the one to use:')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Nord Stage 4: Program Change 5' }));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: /Program 1/ })).toHaveValue('5');
  });
});

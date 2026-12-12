import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import {
  createCueEvent,
  createMidiButtonEvent,
  createTempoChangeEvent,
} from '../../../mocks/songEvents';
import { createMidiEvent } from '../../../mocks/songs';
import { StoreProvider } from '../../../store/StoreProvider';
import { getMockStore } from '../../../testUtils';
import { MetronomeControl } from './MetronomeControl';
import type { MetronomeControlProps } from './MetronomeControl';

const useSequencerTransportMock = vi.fn();
const speakTextMock = vi.fn();

vi.mock('../../../hooks/speakText', () => ({
  speakText: (text: string, options: unknown) => speakTextMock(text, options),
}));

vi.mock('../../../hooks/useSequencerTransport', () => ({
  useSequencerTransport: (args: unknown) => {
    useSequencerTransportMock(args);

    return { currentBeat: 0, currentMeasure: 0 };
  },
}));

describe('MetronomeControl', () => {
  const events = [
    createCueEvent({ beat: 1, id: 'cue-2', measure: 8, text: 'Chorus' }),
    createTempoChangeEvent({ bpm: 100, id: 'tempo-1', measure: 4 }),
    createCueEvent({ beat: 3, id: 'cue-1', measure: 2, text: 'Verse' }),
  ];

  // Everything is silent unless the test turns a channel up in the mixer
  const silentMixer = {
    announcement: 0,
    cue: 0,
    cueCount: 0,
    metronome: 50,
    songCount: 0,
  };

  const renderComponent = async ({
    mixer = {},
    ...props
  }: Partial<MetronomeControlProps> & { mixer?: Record<string, number> } = {}) => {
    const { persister, store } = getMockStore();
    store.setValue('mixer', JSON.stringify({ ...silentMixer, ...mixer }));
    await persister.save();

    return render(
      <StoreProvider>
        <MetronomeControl bpm={120} events={events} isReady isSupported outputs={[]} {...props} />
      </StoreProvider>,
    );
  };

  const getLastTransportProps = () => useSequencerTransportMock.mock.lastCall?.[0];

  beforeEach(() => {
    useSequencerTransportMock.mockClear();
    speakTextMock.mockReset();
    speakTextMock.mockReturnValue(() => {});
  });

  it('opens a list of the events in song order on a long press', async () => {
    const user = userEvent.setup();
    await renderComponent();

    await user.pointer({
      keys: '[MouseLeft>]',
      target: await screen.findByTitle('Start metronome, long press to choose a start point'),
    });

    const items = await screen.findAllByRole('menuitem');
    expect(items.map((item) => item.textContent)).toEqual([
      'M2:B3Verse',
      'M4:B1Tempo change 100 BPM',
      'M8:B1Chorus',
    ]);
  });

  it('labels MIDI button events with the name of their MIDI event', async () => {
    const user = userEvent.setup();
    await renderComponent({
      events: [createMidiButtonEvent({ measure: 3, midiEventId: 'midi-1' })],
      midiEvents: [createMidiEvent({ id: 'midi-1', label: 'Keys on' })],
    });

    await user.pointer({
      keys: '[MouseRight]',
      target: await screen.findByTitle('Start metronome, long press to choose a start point'),
    });

    expect(await screen.findByRole('menuitem', { name: /Keys on/ })).toHaveTextContent(
      'M3:B1Keys on',
    );
  });

  it('starts from a MIDI button event without announcing anything', async () => {
    const user = userEvent.setup();
    await renderComponent({
      events: [createMidiButtonEvent({ measure: 3, midiEventId: 'midi-1' })],
      midiEvents: [createMidiEvent({ id: 'midi-1', label: 'Keys on' })],
      mixer: { announcement: 40, cue: 100 },
      songTitle: 'Superstition',
    });

    await user.pointer({
      keys: '[MouseRight]',
      target: await screen.findByTitle('Start metronome, long press to choose a start point'),
    });
    await user.click(await screen.findByRole('menuitem', { name: /Keys on/ }));

    expect(speakTextMock).not.toHaveBeenCalled();
    expect(getLastTransportProps()).toMatchObject({
      isRunning: true,
      startPosition: { beat: 1, measure: 3 },
    });
  });

  describe('panic button', () => {
    const startPlaying = async (props: Partial<MetronomeControlProps> = {}) => {
      const user = userEvent.setup();
      await renderComponent(props);
      await user.click(
        await screen.findByTitle('Start metronome, long press to choose a start point'),
      );

      return user;
    };

    it('is only there while the metronome runs on a song with events', async () => {
      await renderComponent();
      expect(screen.queryByRole('button', { name: /^Panic/ })).not.toBeInTheDocument();

      await userEvent.click(
        await screen.findByTitle('Start metronome, long press to choose a start point'),
      );
      expect(await screen.findByRole('button', { name: /^Panic/ })).toBeInTheDocument();
    });

    it('is not there for a song without events', async () => {
      await startPlaying({ events: [] });

      expect(screen.queryByRole('button', { name: /^Panic/ })).not.toBeInTheDocument();
    });

    it('turns off the events and the MIDI triggers until the metronome stops', async () => {
      const onBeatChange = vi.fn();
      const user = await startPlaying({ onBeatChange });
      expect(getLastTransportProps()).toMatchObject({ isPanicked: false, onBeatChange });

      await user.click(await screen.findByRole('button', { name: /^Panic/ }));

      expect(getLastTransportProps()).toMatchObject({ isPanicked: true, isRunning: true });
      expect(getLastTransportProps().onBeatChange).toBeUndefined();
      expect(screen.getByRole('button', { name: /^Panic/ })).toHaveAttribute(
        'aria-pressed',
        'true',
      );

      await user.click(screen.getByTitle('Stop metronome'));
      await user.click(screen.getByTitle(/^Start metronome/));

      expect(getLastTransportProps()).toMatchObject({ isPanicked: false, onBeatChange });
    });
  });

  it('starts from the selected cue', async () => {
    const user = userEvent.setup();
    await renderComponent();

    await user.pointer({
      keys: '[MouseLeft>]',
      target: await screen.findByTitle('Start metronome, long press to choose a start point'),
    });
    await user.click(await screen.findByRole('menuitem', { name: /Chorus/ }));

    expect(screen.getByTitle('Stop metronome')).toBeInTheDocument();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(getLastTransportProps()).toMatchObject({
      isRunning: true,
      startPosition: { beat: 1, measure: 8 },
    });
  });

  it('speaks the cue before the pre count when starting from it', async () => {
    const user = userEvent.setup();
    await renderComponent({ mixer: { cue: 80 } });

    await user.pointer({
      keys: '[MouseLeft>]',
      target: await screen.findByTitle('Start metronome, long press to choose a start point'),
    });
    await user.click(await screen.findByRole('menuitem', { name: /Chorus/ }));

    expect(speakTextMock).toHaveBeenCalledWith(
      'Chorus',
      expect.objectContaining({ language: 'en', volume: 80 }),
    );
    expect(getLastTransportProps()).toMatchObject({ isRunning: false });

    speakTextMock.mock.calls[0][1].onDone();

    expect(await screen.findByTitle('Stop metronome')).toBeInTheDocument();
    await waitFor(() =>
      expect(getLastTransportProps()).toMatchObject({
        isRunning: true,
        startPosition: { beat: 1, measure: 8 },
      }),
    );
  });

  it('speaks the song title at the announcement volume', async () => {
    const user = userEvent.setup();
    await renderComponent({ mixer: { announcement: 30, cue: 100 }, songTitle: 'Superstition' });

    await user.click(
      await screen.findByTitle('Start metronome, long press to choose a start point'),
    );

    expect(speakTextMock).toHaveBeenCalledWith(
      'Superstition',
      expect.objectContaining({ volume: 30 }),
    );
  });

  it('speaks a cue on the first beat after the song title, before the pre count', async () => {
    const user = userEvent.setup();
    await renderComponent({
      events: [createCueEvent({ text: 'Drums only' })],
      mixer: { announcement: 40, cue: 100 },
      songTitle: 'The Trammps medley',
    });

    await user.click(
      await screen.findByTitle('Start metronome, long press to choose a start point'),
    );

    expect(speakTextMock).toHaveBeenCalledTimes(1);
    expect(speakTextMock).toHaveBeenLastCalledWith(
      'The Trammps medley',
      expect.objectContaining({ volume: 40 }),
    );

    speakTextMock.mock.lastCall?.[1].onDone();

    expect(speakTextMock).toHaveBeenCalledTimes(2);
    expect(speakTextMock).toHaveBeenLastCalledWith(
      'Drums only',
      expect.objectContaining({ language: 'en', volume: 40 }),
    );
    expect(getLastTransportProps()).toMatchObject({ isRunning: false });

    speakTextMock.mock.lastCall?.[1].onDone();

    expect(await screen.findByTitle('Stop metronome')).toBeInTheDocument();
  });

  it('speaks a cue on the first beat without a song title', async () => {
    const user = userEvent.setup();
    await renderComponent({
      events: [createCueEvent({ text: 'Drums only' })],
      mixer: { announcement: 40, cue: 100 },
    });

    await user.click(
      await screen.findByTitle('Start metronome, long press to choose a start point'),
    );

    expect(speakTextMock).toHaveBeenCalledExactlyOnceWith(
      'Drums only',
      expect.objectContaining({ language: 'en', volume: 40 }),
    );
  });

  it('does not speak a cue on the first beat when the announcement is muted', async () => {
    const user = userEvent.setup();
    await renderComponent({
      events: [createCueEvent({ text: 'Drums only' })],
      mixer: { announcement: 0, cue: 100 },
    });

    await user.click(
      await screen.findByTitle('Start metronome, long press to choose a start point'),
    );

    expect(speakTextMock).not.toHaveBeenCalled();
    expect(await screen.findByTitle('Stop metronome')).toBeInTheDocument();
  });

  it('opens the list with the context menu', async () => {
    const user = userEvent.setup();
    await renderComponent();

    await user.pointer({
      keys: '[MouseRight]',
      target: await screen.findByTitle('Start metronome, long press to choose a start point'),
    });

    expect(await screen.findByRole('menu', { name: 'Start from cue' })).toBeInTheDocument();
  });

  it('starts from the beginning of the song on a normal click', async () => {
    const user = userEvent.setup();
    await renderComponent();

    await user.click(
      await screen.findByTitle('Start metronome, long press to choose a start point'),
    );

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(getLastTransportProps()).toMatchObject({ isRunning: true, startPosition: undefined });
  });

  it('does not open a list without events', async () => {
    const user = userEvent.setup();
    await renderComponent({ events: [] });

    await user.pointer({
      keys: '[MouseRight]',
      target: await screen.findByTitle('Start metronome, long press to choose a start point'),
    });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes the list with escape', async () => {
    const user = userEvent.setup();
    await renderComponent();

    await user.pointer({
      keys: '[MouseRight]',
      target: await screen.findByTitle('Start metronome, long press to choose a start point'),
    });
    await screen.findByRole('menu');
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  describe('floating button', () => {
    const START_TITLE = 'Start metronome, long press to choose a start point';
    let reportVisibility: (isIntersecting: boolean) => void;

    beforeEach(() => {
      vi.stubGlobal(
        'IntersectionObserver',
        class {
          constructor(callback: (entries: { isIntersecting: boolean }[]) => void) {
            reportVisibility = (isIntersecting) => callback([{ isIntersecting }]);
          }
          disconnect() {}
          observe() {}
        },
      );
    });

    afterEach(() => {
      vi.unstubAllGlobals();
    });

    const renderWithSlot = async () => {
      const slot = document.createElement('div');
      document.body.append(slot);
      await renderComponent({ floatingSlot: slot });

      return slot;
    };

    it('does not render in the slot while the inline button is fully visible', async () => {
      const slot = await renderWithSlot();
      await screen.findByTitle(START_TITLE);

      expect(slot).toBeEmptyDOMElement();
    });

    it('renders in the slot once the inline button scrolls out of view', async () => {
      const slot = await renderWithSlot();
      await screen.findByTitle(START_TITLE);

      act(() => reportVisibility(false));
      expect(within(slot).getByTitle(START_TITLE)).toBeInTheDocument();

      act(() => reportVisibility(true));
      expect(slot).toBeEmptyDOMElement();
    });

    it('does not render in the slot when there is none', async () => {
      await renderComponent();
      await screen.findByTitle(START_TITLE);

      act(() => reportVisibility(false));

      expect(screen.getAllByTitle(START_TITLE)).toHaveLength(1);
    });

    it('starts the metronome from the floating button', async () => {
      const user = userEvent.setup();
      const slot = await renderWithSlot();
      await screen.findByTitle(START_TITLE);
      act(() => reportVisibility(false));

      await user.click(within(slot).getByTitle(START_TITLE));

      await waitFor(() => expect(getLastTransportProps().isRunning).toBe(true));
    });

    it('opens the cue menu next to the floating button only', async () => {
      const user = userEvent.setup();
      const slot = await renderWithSlot();
      await screen.findByTitle(START_TITLE);
      act(() => reportVisibility(false));

      await user.pointer({ keys: '[MouseRight]', target: within(slot).getByTitle(START_TITLE) });

      expect(await screen.findAllByRole('menu')).toHaveLength(1);
      expect(within(slot).getByRole('menu')).toBeInTheDocument();
    });
  });
});

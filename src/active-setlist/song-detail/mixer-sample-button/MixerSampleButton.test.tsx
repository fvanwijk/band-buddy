import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { StoreProvider } from '../../../store/StoreProvider';
import { getMockStore } from '../../../testUtils';
import { MixerSampleButton } from './MixerSampleButton';

const speakTextMock = vi.hoisted(() => vi.fn());
const useSequencerTransportMock = vi.hoisted(() => vi.fn());

vi.mock('../../../hooks/speakText', () => ({
  speakText: (text: string, options: unknown) => speakTextMock(text, options),
}));

vi.mock('../../../hooks/useSequencerTransport', () => ({
  useSequencerTransport: (args: unknown) => {
    useSequencerTransportMock(args);

    return { currentBeat: 0, currentMeasure: 0 };
  },
}));

describe('MixerSampleButton', () => {
  const renderComponent = async (mixer: Record<string, number> = {}) => {
    const { persister, store } = getMockStore();
    store.setValue('mixer', JSON.stringify(mixer));
    store.setValue('cueOffsetBeats', -4);
    await persister.save();

    render(<MixerSampleButton />, { wrapper: StoreProvider });

    return userEvent.setup();
  };

  const getTransportProps = () => useSequencerTransportMock.mock.lastCall?.[0];

  beforeEach(() => {
    speakTextMock.mockReset();
    speakTextMock.mockReturnValue(() => {});
    useSequencerTransportMock.mockClear();
  });

  it('speaks the song title and the cue on the first beat before the song starts', async () => {
    const user = await renderComponent({ announcement: 40 });

    await user.click(await screen.findByRole('button', { name: 'Play sample' }));

    expect(speakTextMock).toHaveBeenCalledExactlyOnceWith(
      'Song title',
      expect.objectContaining({ volume: 40 }),
    );
    expect(getTransportProps()).toMatchObject({ isRunning: false });

    await act(async () => speakTextMock.mock.lastCall?.[1].onDone());

    expect(speakTextMock).toHaveBeenLastCalledWith(
      'Pre-song cue',
      expect.objectContaining({ volume: 40 }),
    );
    expect(getTransportProps()).toMatchObject({ isRunning: false });

    await act(async () => speakTextMock.mock.lastCall?.[1].onDone());

    expect(await screen.findByRole('button', { name: 'Stop sample' })).toBeInTheDocument();
    await vi.waitFor(() => expect(getTransportProps()).toMatchObject({ isRunning: true }));
  });

  it('plays a slow 6/8 song with the mixer levels and a counted-in cue', async () => {
    const user = await renderComponent({
      cue: 90,
      cueCount: 80,
      metronome: 60,
      songCount: 30,
    });

    await user.click(await screen.findByRole('button', { name: 'Play sample' }));

    expect(getTransportProps()).toMatchObject({
      bpm: 60,
      cueCountVolume: 80,
      cueOffsetBeats: -4,
      cueVolume: 90,
      metronomeVolume: 60,
      songCountVolume: 30,
      timeSignature: '6/8',
    });
    expect(getTransportProps().events).toEqual([
      expect.objectContaining({ measure: 1, text: 'Pre-song cue' }),
      expect.objectContaining({ measure: 4, preCount: true, text: 'Cue' }),
    ]);
  });

  it('starts right away when the announcement is muted', async () => {
    const user = await renderComponent({ announcement: 0 });

    await user.click(await screen.findByRole('button', { name: 'Play sample' }));

    expect(speakTextMock).not.toHaveBeenCalled();
    await vi.waitFor(() => expect(getTransportProps()).toMatchObject({ isRunning: true }));
  });

  it('stops while it is being spoken', async () => {
    const cancelSpeech = vi.fn();
    speakTextMock.mockReturnValue(cancelSpeech);
    const user = await renderComponent();

    await user.click(await screen.findByRole('button', { name: 'Play sample' }));
    await user.click(screen.getByRole('button', { name: 'Stop sample' }));

    expect(cancelSpeech).toHaveBeenCalled();
    expect(screen.getByRole('button', { name: 'Play sample' })).toBeInTheDocument();
    expect(getTransportProps()).toMatchObject({ isRunning: false });
  });

  it('stops after the end of the sample', async () => {
    const user = await renderComponent({ announcement: 0 });
    await user.click(await screen.findByRole('button', { name: 'Play sample' }));
    await vi.waitFor(() => expect(getTransportProps()).toMatchObject({ isRunning: true }));

    await act(async () => getTransportProps().onBeatChange(1, 5));

    expect(await screen.findByRole('button', { name: 'Play sample' })).toBeInTheDocument();
  });
});

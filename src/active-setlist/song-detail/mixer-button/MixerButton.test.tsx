import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';

import { StoreProvider } from '../../../store/StoreProvider';
import { getMockStore } from '../../../testUtils';
import { MixerButton } from './MixerButton';

// The sample needs browser audio, which jsdom doesn't have
vi.mock('../../../hooks/useSequencerTransport', () => ({
  useSequencerTransport: () => ({ currentBeat: 0, currentMeasure: 0 }),
}));

describe('MixerButton', () => {
  const getPersistedMixer = () =>
    JSON.parse(JSON.parse(localStorage.getItem('band-buddy') ?? '[]')[1].mixer);

  const renderComponent = async (mixer?: Record<string, number>) => {
    if (mixer) {
      const { persister, store } = getMockStore();
      store.setValue('mixer', JSON.stringify(mixer));
      await persister.save();
    }

    render(<MixerButton />, { wrapper: StoreProvider });
    const user = userEvent.setup();
    await user.click(await screen.findByTitle('Mixer'));

    return user;
  };

  it('orders the default levels: count-in and announcement softest, then the metronome, then the cues', async () => {
    await renderComponent();

    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Cue volume' })).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
    expect(screen.getByRole('slider', { name: 'Cue count-in volume' })).toHaveAttribute(
      'aria-valuenow',
      '100',
    );
    expect(screen.getByRole('slider', { name: 'Song announcement volume' })).toHaveAttribute(
      'aria-valuenow',
      '40',
    );
    expect(screen.getByRole('slider', { name: 'Song count-in volume' })).toHaveAttribute(
      'aria-valuenow',
      '40',
    );
    expect(screen.getByRole('slider', { name: 'Metronome volume' })).toHaveAttribute(
      'aria-valuenow',
      '70',
    );
  });

  it('starts Spotify and YouTube at half of the slider', async () => {
    await renderComponent();

    expect(screen.getByRole('slider', { name: 'Spotify volume' })).toHaveAttribute(
      'aria-valuenow',
      '50',
    );
    expect(screen.getByRole('slider', { name: 'YouTube volume' })).toHaveAttribute(
      'aria-valuenow',
      '50',
    );
  });

  it('shows the saved levels, and Off for a muted channel', async () => {
    await renderComponent({ metronome: 0, songCount: 35 });

    expect(screen.getByRole('slider', { name: 'Metronome volume' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    expect(screen.getByText('Off')).toBeInTheDocument();
    expect(screen.getByText('35%')).toBeInTheDocument();
  });

  it('persists a changed level together with the other levels', async () => {
    const user = await renderComponent({ metronome: 60 });

    screen.getByRole('slider', { name: 'Song count-in volume' }).focus();
    await user.keyboard('{ArrowDown}');

    expect(getPersistedMixer()).toMatchObject({ metronome: 60, songCount: 39 });
  });

  it('resets a level to its default with a double click', async () => {
    // jsdom has no pointer capture, which the slider uses while dragging
    Element.prototype.hasPointerCapture = () => false;
    Element.prototype.setPointerCapture = () => {};
    Element.prototype.releasePointerCapture = () => {};
    const user = await renderComponent({ metronome: 90 });

    await user.dblClick(screen.getByRole('slider', { name: 'Metronome volume' }));

    expect(screen.getByRole('slider', { name: 'Metronome volume' })).toHaveAttribute(
      'aria-valuenow',
      '70',
    );
    expect(getPersistedMixer()).toMatchObject({ metronome: 70 });
  });

  it('closes with the close button', async () => {
    const user = await renderComponent();

    await user.click(screen.getByRole('button', { name: 'Close dialog' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

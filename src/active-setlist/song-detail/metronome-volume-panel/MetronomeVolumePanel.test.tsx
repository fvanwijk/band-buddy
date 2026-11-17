import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vite-plus/test';

import { StoreProvider } from '../../../store/StoreProvider';
import { getMockStore } from '../../../testUtils';
import { MetronomeVolumePanel } from './MetronomeVolumePanel';

describe('MetronomeVolumePanel', () => {
  const renderComponent = async (initialVolume?: number, preCountVolume?: number) => {
    const { store, persister } = getMockStore();
    if (initialVolume !== undefined) {
      store.setValue('metronomeVolume', initialVolume);
    }
    if (preCountVolume !== undefined) {
      store.setValue('preCountVolume', preCountVolume);
    }
    await persister.save();

    render(<MetronomeVolumePanel />, { wrapper: StoreProvider });
    await screen.findByText('Metronome volume');
  };

  it('renders heading and rounded volume percentage', async () => {
    await renderComponent(42.4);

    expect(screen.getByText('Metronome volume')).toBeInTheDocument();
    expect(screen.getByText('42%')).toBeInTheDocument();
  });

  it('updates volume when slider changes', async () => {
    await renderComponent(40);

    fireEvent.change(screen.getByRole('slider', { name: 'Metronome volume' }), {
      target: { value: '71.8' },
    });

    expect(screen.getByText('72%')).toBeInTheDocument();
    expect(localStorage.getItem('band-buddy')).toContain('"metronomeVolume":71.8');
  });

  it('defaults both channels to 100%', async () => {
    await renderComponent();

    expect(screen.getByRole('slider', { name: 'Metronome volume' })).toHaveValue('100');
    expect(screen.getByRole('slider', { name: 'Cue/pre count volume' })).toHaveValue('100');
  });

  it('preserves saved mute levels', async () => {
    await renderComponent(0, 0);

    expect(screen.getByRole('slider', { name: 'Metronome volume' })).toHaveValue('0');
    expect(screen.getByRole('slider', { name: 'Cue/pre count volume' })).toHaveValue('0');
    expect(screen.getByText('Off')).toBeInTheDocument();
  });

  it('updates the cue/pre count volume when its slider changes', async () => {
    await renderComponent(40);

    fireEvent.change(screen.getByRole('slider', { name: 'Cue/pre count volume' }), {
      target: { value: '30' },
    });

    expect(screen.getByText('30%')).toBeInTheDocument();
    expect(localStorage.getItem('band-buddy')).toContain('"preCountVolume":30');
  });
});

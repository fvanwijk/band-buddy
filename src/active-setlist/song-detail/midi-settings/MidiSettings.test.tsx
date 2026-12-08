import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vite-plus/test';

import { MidiEventLogProvider } from '../../../contexts/MidiEventLogContext';
import { StoreProvider } from '../../../store/StoreProvider';
import { MidiSettings } from './MidiSettings';

describe('MidiSettings', () => {
  const getPersistedStore = () => localStorage.getItem('band-buddy') ?? '';

  const renderComponent = async () => {
    render(<MidiSettings />, {
      wrapper: ({ children }) => (
        <StoreProvider>
          <MidiEventLogProvider>{children}</MidiEventLogProvider>
        </StoreProvider>
      ),
    });
    await screen.findByRole('checkbox', { name: 'Skip MIDI on song change' });
  };

  it('updates skip MIDI on song change setting when checkbox is toggled', async () => {
    const user = userEvent.setup();
    await renderComponent();

    await user.click(screen.getByRole('checkbox', { name: 'Skip MIDI on song change' }));

    await waitFor(() => {
      expect(getPersistedStore()).toContain('"skipMidiOnSongChange":true');
    });
  });

  it('updates the MIDI event log setting when checkbox is toggled', async () => {
    const user = userEvent.setup();
    await renderComponent();

    await user.click(screen.getByRole('checkbox', { name: 'Show MIDI event log' }));

    await waitFor(() => {
      expect(getPersistedStore()).toContain('"showMidiEventLogPanel":true');
    });
  });
});

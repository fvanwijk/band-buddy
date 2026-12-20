import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vite-plus/test';

import { createSong, createSongTable } from '../../../mocks/songs';
import { StoreProvider } from '../../../store/StoreProvider';
import { getMockStore } from '../../../testUtils';
import type { Song } from '../../../types';
import { SettingsPanel, type SettingsPanelProps } from './SettingsPanel';

describe('SettingsPanel', () => {
  const getPersistedStore = () => localStorage.getItem('band-buddy') ?? '';

  const songWithAllSettings = createSong({
    id: '1',
    lyrics: 'Lyrics',
    transpose: 2,
  });

  const renderComponent = async (song: Song, props: Partial<SettingsPanelProps> = {}) => {
    const { store, persister } = getMockStore();
    store.setValue('showDrawingTools', true);
    store.setRow(
      'songs',
      song.id,
      createSongTable({
        artist: song.artist,
        bpm: song.bpm,
        defaultTab: song.defaultTab,
        key: song.key,
        lyrics: song.lyrics,
        timeSignature: song.timeSignature,
        title: song.title,
        transpose: song.transpose,
      }),
    );
    await persister.save();

    render(
      <SettingsPanel
        onSheetMusicZoomChange={() => {}}
        onZoomChange={() => {}}
        song={song}
        zoom={1}
        {...props}
      />,
      {
        wrapper: StoreProvider,
      },
    );
    await screen.findByTitle('Settings');
  };

  it('only renders always-visible settings when song has no configurable fields', async () => {
    const user = userEvent.setup();

    await renderComponent(
      createSong({
        artist: 'Unknown',
        bpm: undefined,
        id: '2',
        key: undefined,
        lyrics: undefined,
        timeSignature: undefined,
        title: 'Untitled',
        transpose: undefined,
      }),
    );

    await user.click(screen.getByTitle('Settings'));

    expect(screen.queryByText('No settings available for this song.')).not.toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Show drawing tools' })).toBeInTheDocument();
    expect(screen.queryByRole('slider', { name: 'Zoom' })).not.toBeInTheDocument();
  });

  it('renders settings panels when song has configurable fields', async () => {
    const user = userEvent.setup();

    await renderComponent(songWithAllSettings);

    await user.click(screen.getByTitle('Settings'));

    expect(screen.queryByRole('button', { name: 'Transpose up' })).not.toBeInTheDocument();
    expect(screen.getByRole('slider', { name: 'Zoom' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: 'Show drawing tools' })).toBeChecked();
  });

  it('updates drawing tools setting when checkbox is toggled', async () => {
    const user = userEvent.setup();
    await renderComponent(songWithAllSettings);

    await user.click(screen.getByTitle('Settings'));
    await user.click(screen.getByRole('checkbox', { name: 'Show drawing tools' }));

    await waitFor(() => {
      expect(getPersistedStore()).toContain('"showDrawingTools":false');
    });
  });

  it('updates hide empty tabs setting when checkbox is toggled', async () => {
    const user = userEvent.setup();
    await renderComponent(songWithAllSettings);

    await user.click(screen.getByTitle('Settings'));
    expect(screen.getByRole('checkbox', { name: 'Hide empty tabs' })).not.toBeChecked();
    await user.click(screen.getByRole('checkbox', { name: 'Hide empty tabs' }));

    await waitFor(() => {
      expect(getPersistedStore()).toContain('"hideEmptyTabs":true');
    });
  });

  it('updates default tab when select field changes', async () => {
    const user = userEvent.setup();
    await renderComponent(songWithAllSettings);

    await user.click(screen.getByTitle('Settings'));
    fireEvent.change(screen.getByRole('combobox', { name: 'Default tab' }), {
      target: { value: 'sequencer' },
    });

    await waitFor(() => {
      expect(getPersistedStore()).toContain('"defaultTab":"sequencer"');
    });
  });

  it('only renders the sheet music zoom when the sheet music tab is active', async () => {
    const user = userEvent.setup();
    await renderComponent(songWithAllSettings, { isSheetMusicTabActive: true });

    await user.click(screen.getByTitle('Settings'));

    expect(screen.getByRole('slider', { name: 'Sheet music zoom' })).toBeInTheDocument();
  });

  it('does not render the sheet music zoom on other tabs', async () => {
    const user = userEvent.setup();
    await renderComponent(songWithAllSettings);

    await user.click(screen.getByTitle('Settings'));

    expect(screen.queryByRole('slider', { name: 'Sheet music zoom' })).not.toBeInTheDocument();
  });

  it('defaults the select field to auto when no song preference is stored', async () => {
    const user = userEvent.setup();
    await renderComponent(songWithAllSettings);

    await user.click(screen.getByTitle('Settings'));

    expect(screen.getByRole('combobox', { name: 'Default tab' })).toHaveValue('auto');
  });
});

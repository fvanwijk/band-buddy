import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { createRoutesStub } from 'react-router-dom';
import { describe, expect, it, vi } from 'vite-plus/test';

import { MidiEventLogProvider } from '../../../contexts/MidiEventLogContext';
import { seedStore } from '../../../mocks/seed';
import { StoreProvider } from '../../../store/StoreProvider';
import { MockQueryClientProvider, MockSpotifyProvider, getMockStore } from '../../../testUtils';
import { SongDetailPage } from './SongDetailPage';

const useSequencerTransportMock = vi.fn();
const useMidiDevicesMock = vi.fn();

vi.mock('../../../hooks/useSequencerTransport', () => ({
  useSequencerTransport: (args: unknown) => {
    useSequencerTransportMock(args);

    return {
      currentBeat: 0,
      currentMeasure: 0,
    };
  },
}));

vi.mock('../../../midi/useMidiDevices', () => ({
  useMidiDevices: () => useMidiDevicesMock(),
}));

describe('SongDetailPage', () => {
  const allSongDataCells = ['lyrics', 'midiEvents', 'notes', 'sheetMusicFilename'];

  const renderComponent = async ({
    clearedSongCells = [],
    defaultTab,
    songCells = {},
    hideEmptyTabs = false,
    isSupported = true,
    tab,
    triggerState,
    values = {},
    withAutoMidiButtonTrigger = false,
    withSongChangeButton = false,
  }: {
    clearedSongCells?: string[];
    defaultTab?: 'lyrics' | 'sequencer' | 'text-notes' | 'sheet-music';
    hideEmptyTabs?: boolean;
    isSupported?: boolean;
    songCells?: Record<string, boolean | string>;
    tab?: string;
    triggerState?: { triggerMidi: boolean };
    values?: Record<string, number>;
    withAutoMidiButtonTrigger?: boolean;
    withSongChangeButton?: boolean;
  } = {}) => {
    const sendProgramChangeMock = vi.fn();
    const { store, persister } = getMockStore();
    seedStore(store);
    if (defaultTab) {
      store.setPartialRow('songs', '0', { defaultTab });
    }
    if (hideEmptyTabs) {
      store.setValue('hideEmptyTabs', true);
    }
    clearedSongCells.forEach((cell) => store.delCell('songs', '0', cell));
    store.setPartialRow('songs', '0', songCells);
    if (withAutoMidiButtonTrigger) {
      const songRow = store.getRow('songs', '0') as Record<string, unknown>;
      const midiEvents = JSON.parse(String(songRow.midiEvents)) as Array<{
        id: string;
        label: string;
      }>;
      const targetMidiEvent = midiEvents.find((event) => event.label === 'Organ') ?? midiEvents[0];

      store.setPartialRow('songs', '0', {
        events: JSON.stringify([
          {
            beat: 1,
            id: 'trigger-1',
            measure: 1,
            midiEventId: targetMidiEvent.id,
            type: 'midiButton',
          },
        ]),
      });
    }
    if (withSongChangeButton) {
      const songRow = store.getRow('songs', '0') as Record<string, unknown>;
      const midiEvents = (JSON.parse(String(songRow.midiEvents)) as Array<{ label: string }>).map(
        (event) => (event.label === 'Organ' ? { ...event, triggerOnSongChange: true } : event),
      );
      store.setPartialRow('songs', '0', { midiEvents: JSON.stringify(midiEvents) });
    }
    store.setValue('activeSetlistId', '1');
    store.setValues({ ...store.getValues(), ...values });
    await persister.save();

    useMidiDevicesMock.mockReturnValue({
      error: null,
      inputs: [],
      isReady: true,
      isSupported,
      outputs: [{ id: '1', sendProgramChange: sendProgramChangeMock }],
    });

    const RoutesStub = createRoutesStub([
      {
        Component: () => <SongDetailPage />,
        path: '/play/:setlistId/:setlistSongId/:tab?',
      },
    ]);

    const route = tab ? `/play/0/0/${tab}` : '/play/0/0';

    render(<RoutesStub initialEntries={[{ pathname: route, state: triggerState }]} />, {
      wrapper: ({ children }) => (
        <StoreProvider>
          <MockQueryClientProvider>
            <MockSpotifyProvider>
              <MidiEventLogProvider>{children}</MidiEventLogProvider>
            </MockSpotifyProvider>
          </MockQueryClientProvider>
        </StoreProvider>
      ),
    });

    return { sendProgramChangeMock };
  };

  it('renders current song and next navigation button', async () => {
    await renderComponent();

    expect(await screen.findByText('Bohemian Rhapsody')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'September' })).toHaveAttribute('href', '/play/0/1');
  });

  it('renders the Spotify player when the song has a Spotify ID', async () => {
    await renderComponent();

    expect(await screen.findByRole('slider', { name: 'Song progress' })).toBeInTheDocument();
  });

  it('renders the YouTube player when the song has a YouTube ID', async () => {
    await renderComponent({ songCells: { youtubeId: 'dQw4w9WgXcQ' } });

    expect(await screen.findByRole('slider', { name: 'YouTube progress' })).toBeInTheDocument();
  });

  it('does not render the YouTube player for a song without a YouTube ID', async () => {
    await renderComponent();

    expect(await screen.findByText('Bohemian Rhapsody')).toBeInTheDocument();
    expect(screen.queryByRole('slider', { name: 'YouTube progress' })).not.toBeInTheDocument();
  });

  it('does not render the Spotify player for a song without a Spotify ID', async () => {
    await renderComponent({ clearedSongCells: ['spotifyId'] });

    expect(await screen.findByText('Bohemian Rhapsody')).toBeInTheDocument();
    expect(screen.queryByRole('slider', { name: 'Song progress' })).not.toBeInTheDocument();
  });

  it('sends song change MIDI buttons when the song was selected explicitly', async () => {
    const { sendProgramChangeMock } = await renderComponent({
      triggerState: { triggerMidi: true },
      withSongChangeButton: true,
    });

    await waitFor(() => {
      expect(sendProgramChangeMock).toHaveBeenCalledWith(12, { channels: [1] });
    });
    expect(sendProgramChangeMock).toHaveBeenCalledTimes(1);
  });

  it('does not send song change MIDI buttons without the explicit selection state', async () => {
    const { sendProgramChangeMock } = await renderComponent({ withSongChangeButton: true });

    expect(await screen.findByText('Bohemian Rhapsody')).toBeInTheDocument();
    expect(sendProgramChangeMock).not.toHaveBeenCalled();
  });

  it('toggles metronome button title when clicked', async () => {
    const user = userEvent.setup();

    await renderComponent();

    expect(screen.queryByTitle('Metronome counter')).not.toBeInTheDocument();

    await user.click(
      await screen.findByTitle('Start metronome, long press to choose a start point'),
    );

    expect(screen.getByTitle('Stop metronome')).toBeInTheDocument();
    expect(await screen.findByTitle('Metronome counter')).toBeInTheDocument();
  });

  it('triggers MIDI program change when device is available', async () => {
    const user = userEvent.setup();
    const { sendProgramChangeMock } = await renderComponent({ tab: 'sequencer' });

    await user.click(await screen.findByRole('button', { name: 'Organ' }));

    expect(sendProgramChangeMock).toHaveBeenCalledWith(12, { channels: [1] });
  });

  it('disables midi buttons when MIDI is not supported', async () => {
    await renderComponent({ isSupported: false, tab: 'sequencer' });

    expect(await screen.findByRole('button', { name: 'Organ' })).toBeDisabled();
  });

  it('uses explicit route tab even when default tab differs', async () => {
    await renderComponent({ defaultTab: 'sequencer', tab: 'text-notes' });

    expect(
      await screen.findByRole('tab', { name: 'Text notes', selected: true }),
    ).toBeInTheDocument();
  });

  it('shows the text notes as alert on every tab when always show notes is enabled', async () => {
    await renderComponent({ songCells: { alwaysShowNotes: true }, tab: 'sequencer' });

    expect(await screen.findByRole('alert')).toHaveTextContent('Do not play too fast');
    expect(screen.queryByRole('tab', { name: 'Text notes' })).not.toBeInTheDocument();
  });

  it('does not show the text notes alert when always show notes is disabled', async () => {
    await renderComponent({ tab: 'sequencer' });

    expect(
      await screen.findByRole('tab', { name: 'Sequencer', selected: true }),
    ).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('hides tabs without data when hide empty tabs is enabled', async () => {
    await renderComponent({ clearedSongCells: ['sheetMusicFilename'], hideEmptyTabs: true });

    expect(await screen.findByRole('tab', { name: 'Lyrics' })).toBeInTheDocument();
    expect(screen.queryByRole('tab', { name: 'Sheet Music' })).not.toBeInTheDocument();
  });

  it('keeps the text notes tab when hide empty tabs is enabled and there are only drawings', async () => {
    const stroke = { drawMode: true, paths: [{ x: 1, y: 1 }], strokeColor: '#fff', strokeWidth: 2 };
    await renderComponent({
      clearedSongCells: allSongDataCells,
      hideEmptyTabs: true,
      songCells: { textNotesCanvasPaths: JSON.stringify([stroke]) },
    });

    expect(await screen.findByRole('tab', { name: 'Text notes' })).toBeInTheDocument();
    expect(screen.getAllByRole('tab')).toHaveLength(1);
  });

  it('shows an empty state when hide empty tabs is enabled and no tab has data', async () => {
    await renderComponent({ clearedSongCells: allSongDataCells, hideEmptyTabs: true });

    expect(await screen.findByText(/No tabs with data/)).toBeInTheDocument();
    expect(screen.queryByRole('tab')).not.toBeInTheDocument();
  });

  it('shows all tabs when hide empty tabs is disabled and no tab has data', async () => {
    await renderComponent({ clearedSongCells: allSongDataCells });

    expect(await screen.findAllByRole('tab')).toHaveLength(4);
  });

  it('restores the stored lyrics zoom', async () => {
    const user = userEvent.setup();
    await renderComponent({ values: { lyricsZoom: 1.5 } });

    await user.click(await screen.findByTitle('Settings'));

    expect(screen.getByRole('slider', { name: 'Zoom' })).toHaveValue('1.5');
  });

  it('persists the sheet music zoom', async () => {
    const user = userEvent.setup();
    await renderComponent({ tab: 'sheet-music' });

    await user.click(await screen.findByTitle('Settings'));
    fireEvent.change(screen.getByRole('slider', { name: 'Sheet music zoom' }), {
      target: { value: '0.5' },
    });

    await waitFor(() => {
      expect(localStorage.getItem('band-buddy')).toContain('"sheetMusicZoom":0.5');
    });
  });

  it('highlights triggered MIDI button and fades in 1.5 seconds', async () => {
    const user = userEvent.setup();

    await renderComponent({ tab: 'sequencer' });

    await user.click(await screen.findByRole('button', { name: 'Organ' }));

    const organButton = await screen.findByRole('button', { name: 'Organ' });
    expect(organButton.className).toContain('ring-brand-300/80');

    await waitFor(
      () => {
        expect(organButton.className).not.toContain('ring-brand-300/80');
      },
      { timeout: 1800 },
    );
  });
});

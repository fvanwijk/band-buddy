import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';

import {
  createCueEvent,
  createMarkerEvent,
  createMidiButtonEvent,
  createTempoChangeEvent,
  createTextEvent,
} from '../../../../mocks/songEvents';
import { createMidiEvent } from '../../../../mocks/songs';
import { createPlaybackPositionStore, PlaybackPositionContext } from '../../playbackPosition';
import { SongEventTimeline, type SongEventTimelineProps } from './SongEventTimeline';

describe('SongEventTimeline', () => {
  const renderComponent = (props: Partial<SongEventTimelineProps> = {}) =>
    render(
      <SongEventTimeline
        midiEvents={[createMidiEvent({ id: '1', label: 'Piano' })]}
        songEvents={[
          createMidiButtonEvent({ beat: 3, id: 'b', measure: 9, midiEventId: '1' }),
          createCueEvent({ beat: 1, id: 'a', measure: 5, text: 'Chorus' }),
          createTempoChangeEvent({ bpm: 90, id: 'c', measure: 5 }),
        ]}
        {...props}
      />,
    );

  it('lists events by position, with MIDI events as buttons and other events as text', () => {
    renderComponent();

    const groups = within(screen.getByRole('region', { name: 'Song events' })).getAllByText(
      /^(\d+|M\d+:B\d+)$/,
    );
    expect(groups.map((group) => group.textContent)).toEqual(['5', 'M9:B3']);
    expect(screen.getByText('Chorus')).toBeInTheDocument();
    expect(screen.getByText('Tempo change 90 BPM')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Piano' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Chorus' })).not.toBeInTheDocument();
  });

  it('shows the marker first and the text last at the same position, keeping whitespace', () => {
    renderComponent({
      songEvents: [
        createTextEvent({ id: 'text', text: 'Set me free\n  tonight' }),
        createCueEvent({ id: 'cue', text: 'Go' }),
        createMarkerEvent({ id: 'marker', text: 'Chorus' }),
      ],
    });

    const text = screen.getByText(
      (_, element) => element?.textContent === 'Set me free\n  tonight',
    );
    expect(text).toHaveClass('whitespace-pre-wrap');
    expect(screen.getByText('Chorus').compareDocumentPosition(screen.getByText('Go'))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
    expect(screen.getByText('Go').compareDocumentPosition(text)).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });

  it('renders text as lyrics with the chords highlighted, transposed with the song', () => {
    renderComponent({
      songEvents: [createTextEvent({ isLyrics: true, text: 'Am   G\nHello world' })],
      songKey: 'Am',
      transpose: 2,
    });

    expect(screen.getByText('Bm').tagName).toBe('STRONG');
    expect(screen.getByText('A').tagName).toBe('STRONG');
    expect(screen.getByText(/Hello world/).closest('pre')).toHaveClass('font-mono');
  });

  it('does not highlight chords in text that is not lyrics', () => {
    renderComponent({ songEvents: [createTextEvent({ text: 'Am G' })] });

    expect(screen.getByText('Am G')).toBeInTheDocument();
    expect(screen.queryByText('Am')).not.toBeInTheDocument();
  });

  it('triggers the MIDI event when its button is clicked', async () => {
    const user = userEvent.setup();
    const midiEvent = createMidiEvent({ id: '1', label: 'Piano' });
    const onTriggerEvent = vi.fn();
    renderComponent({ midiEvents: [midiEvent], onTriggerEvent });

    await user.click(screen.getByRole('button', { name: 'Piano' }));

    expect(onTriggerEvent).toHaveBeenCalledWith(midiEvent);
  });

  it('disables buttons whose MIDI device is not available', () => {
    renderComponent({ isDisabled: () => true });

    expect(screen.getByRole('button', { name: 'Piano' })).toBeDisabled();
  });

  it('marks the row of the last event that has been reached while the metronome runs', () => {
    const store = createPlaybackPositionStore();
    store.set({ beat: 2, measure: 7 });
    render(
      <PlaybackPositionContext value={store}>
        <SongEventTimeline
          midiEvents={[]}
          songEvents={[
            createCueEvent({ beat: 1, id: 'a', measure: 5, text: 'Verse' }),
            createCueEvent({ beat: 1, id: 'b', measure: 9, text: 'Chorus' }),
          ]}
        />
      </PlaybackPositionContext>,
    );

    const current = screen.getByRole('listitem', { current: 'step' });
    expect(current).toHaveTextContent('Verse');
    expect(current).not.toHaveTextContent('Chorus');
  });

  it('marks no row when the metronome is not running', () => {
    renderComponent();

    expect(screen.queryByRole('listitem', { current: 'step' })).not.toBeInTheDocument();
  });

  it('fills the line between two events up to the current position', () => {
    const store = createPlaybackPositionStore();
    store.set({ beat: 1, measure: 2 });
    const { container } = render(
      <PlaybackPositionContext value={store}>
        <SongEventTimeline
          bpm={120}
          midiEvents={[]}
          songEvents={[
            createCueEvent({ beat: 1, id: 'a', measure: 1, text: 'Verse' }),
            createCueEvent({ beat: 1, id: 'b', measure: 5, text: 'Chorus' }),
          ]}
          timeSignature="4/4"
        />
      </PlaybackPositionContext>,
    );

    expect(container.querySelector('.bg-white')).toHaveStyle({ height: '25%' });
  });

  it('fills the line before the first event when it is not on the first beat of the song', () => {
    const store = createPlaybackPositionStore();
    store.set({ beat: 1, measure: 3 });
    const { container } = render(
      <PlaybackPositionContext value={store}>
        <SongEventTimeline
          bpm={120}
          midiEvents={[]}
          songEvents={[createCueEvent({ beat: 1, id: 'a', measure: 5, text: 'Verse' })]}
          timeSignature="4/4"
        />
      </PlaybackPositionContext>,
    );

    expect(container.querySelector('.bg-white')).toHaveStyle({ height: '50%' });
  });
});

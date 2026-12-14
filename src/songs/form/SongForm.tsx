import { useEffect, useState } from 'react';
import type { FieldErrors } from 'react-hook-form';
import { useFieldArray, useForm } from 'react-hook-form';
import { useNavigate, useParams } from 'react-router-dom';

import { useGetInstruments } from '../../api/useInstruments';
import { useSheetMusic } from '../../hooks/useSheetMusic';
import { isSupportedSheetMusicType } from '../../services/sheetMusicFileTypes';
import { validateSongEvents } from '../../song-events/validateSongEvents';
import type { MidiEvent, Song, SongEvent } from '../../types';
import { Alert } from '../../ui/Alert';
import { FormActions } from '../../ui/form/FormActions';
import { Page } from '../../ui/Page';
import { PageHeader } from '../../ui/PageHeader';
import { Tabs } from '../../ui/Tabs';
import { DetailsTab } from './details/DetailsTab';
import { EventsTab } from './events/EventsTab';
import { LyricsTab } from './lyrics/LyricsTab';
import { calculateMeasures } from './measures';
import { MidiButtonsTab } from './midi/MidiButtonsTab';
import { SettingsTab } from './settings/SettingsTab';
import { SheetMusicFormTab } from './sheet-music/SheetMusicFormTab';
import { TextNotesTab } from './text-notes/TextNotesTab';

type SongSubmitData = Omit<Song, 'id'>;

export type SongFormData = SongSubmitData & {
  durationMinutes?: number;
  durationSeconds?: number;
  keyNote?: string;
  keyQuality?: string;
  sheetMusicFiles?: FileList;
  sheetMusicFilename?: string;
};

export type SongFormProps = {
  backPath: string;
  initialData?: Omit<Song, 'id'>;
  onSubmit: (data: SongSubmitData, sheetMusicFile?: File) => void;
  title: string;
};

export function SongForm({ backPath, initialData, onSubmit, title }: SongFormProps) {
  const [calculatedMeasures, setCalculatedMeasures] = useState<number | null>(null);

  const { id, tab } = useParams<{ id?: string; returnUrl?: string; tab?: string }>();
  const navigate = useNavigate();

  const instruments = useGetInstruments();

  const existingKey = initialData?.key || '';
  const existingNote = existingKey.replace(/m$/, '');
  const existingQuality = existingKey.endsWith('m') ? 'm' : '';

  const {
    control,
    register,
    handleSubmit,
    formState: { errors },
    setValue,
    watch,
  } = useForm<SongFormData>({
    defaultValues: {
      ...initialData,
      defaultTab: initialData?.defaultTab || 'auto',
      durationMinutes: initialData?.duration ? Math.floor(initialData.duration / 60) : undefined,
      durationSeconds: initialData?.duration ? initialData.duration % 60 : undefined,
      keyNote: existingNote || undefined,
      keyQuality: existingNote ? existingQuality : undefined,
      transposeLyrics: initialData?.transposeLyrics ?? true,
    },
  });

  const { append, move, remove, update } = useFieldArray({
    control,
    name: 'midiEvents',
  });
  const { replace: replaceEvents } = useFieldArray({
    control,
    name: 'events',
    rules: {
      validate: (value, formValues) =>
        !validateSongEvents(value ?? [], {
          bpm: formValues.bpm || undefined,
          timeSignature: formValues.timeSignature,
        }).some((issue) => issue.severity === 'error') || 'Some events have errors',
    },
  });

  const durationMins = watch('durationMinutes');
  const durationSecs = watch('durationSeconds');
  const totalDurationSeconds = (durationMins || 0) * 60 + (durationSecs || 0);
  const bpm = watch('bpm');
  const lyrics = watch('lyrics');
  const events: SongEvent[] = watch('events') || [];
  const midiEvents = watch('midiEvents') || [];
  const sheetMusicFiles = watch('sheetMusicFiles');
  const sheetMusicFilename = watch('sheetMusicFilename');
  const timeSignature = watch('timeSignature');
  const cueOffsetBeats = watch('cueOffsetBeats');

  const hasDrawings =
    (initialData?.lyricsCanvasPaths && initialData.lyricsCanvasPaths.length > 0) ||
    (initialData?.canvasPaths && initialData.canvasPaths.length > 0);
  const lyricsChanged = lyrics !== (initialData?.lyrics || '');
  const showDrawingWarning = hasDrawings && lyricsChanged;

  // Fetch existing sheet music when editing
  const { data: existingSheetMusic } = useSheetMusic(
    id,
    !!id && !!sheetMusicFilename && (!sheetMusicFiles || sheetMusicFiles.length === 0),
  );

  // Set sheet music file in form state when fetched
  useEffect(() => {
    if (
      existingSheetMusic &&
      sheetMusicFilename &&
      (!sheetMusicFiles || sheetMusicFiles.length === 0)
    ) {
      const dataTransfer = new DataTransfer();
      dataTransfer.items.add(existingSheetMusic);
      setValue('sheetMusicFiles', dataTransfer.files);
    }
  }, [existingSheetMusic, sheetMusicFiles, sheetMusicFilename, setValue]);

  // Define which fields belong to which tab
  const detailsFields: (keyof SongFormData)[] = [
    'artist',
    'bpm',
    'durationMinutes',
    'durationSeconds',
    'keyNote',
    'keyQuality',
    'language',
    'spotifyId',
    'syncMasterClock',
    'timeSignature',
    'title',
    'transpose',
    'transposeLyrics',
    'youtubeId',
  ];
  const lyricsFields: (keyof SongFormData)[] = ['lyrics'];
  const settingsFields: (keyof SongFormData)[] = ['cueOffsetBeats', 'defaultTab'];

  // Check which tabs have errors
  const hasDetailsErrors = detailsFields.some((field) => !!errors[field]);
  const hasLyricsErrors = lyricsFields.some((field) => !!errors[field]);
  const hasSettingsErrors = settingsFields.some((field) => !!errors[field]);
  const hasEventsErrors = !!errors.events;

  useEffect(() => {
    const measures = calculateMeasures(totalDurationSeconds, bpm, timeSignature);
    setCalculatedMeasures(measures);
  }, [totalDurationSeconds, bpm, timeSignature]);

  // Remove events of MIDI buttons that no longer exist
  useEffect(() => {
    const midiEventIds = new Set(midiEvents.map((event) => event.id));
    const nextEvents = events.filter(
      (event) => event.type !== 'midiButton' || midiEventIds.has(event.midiEventId),
    );

    if (nextEvents.length !== events.length) {
      replaceEvents(nextEvents);
    }
  }, [events, midiEvents, replaceEvents]);

  const selectedTab =
    tab && ['details', 'lyrics', 'sheet-music', 'text-notes', 'sequencer', 'settings'].includes(tab)
      ? tab
      : 'details';
  const songFormBasePath = id ? `/songs/edit/${id}` : '/songs/add';

  const handleTabChange = (tabId: string) => {
    void navigate(`${songFormBasePath}/${tabId}${window.location.search}`);
  };

  const handleFormError = (formErrors: FieldErrors<SongFormData>) => {
    // Check which tabs have errors using the fresh errors object
    const hasDetailsErrors = detailsFields.some((field) => !!formErrors[field]);
    const hasLyricsErrors = lyricsFields.some((field) => !!formErrors[field]);
    const hasSettingsErrors = settingsFields.some((field) => !!formErrors[field]);
    const hasEventsErrors = !!formErrors.events;

    // Navigate to the first tab with errors
    if (hasDetailsErrors) {
      handleTabChange('details');
    } else if (hasLyricsErrors) {
      handleTabChange('lyrics');
    } else if (hasEventsErrors) {
      handleTabChange('sequencer');
    } else if (hasSettingsErrors) {
      handleTabChange('settings');
    }
  };

  const handleFormSubmit = ({
    durationMinutes,
    durationSeconds,
    keyQuality,
    keyNote,
    language,
    sheetMusicFiles,
    defaultTab,
    ...data
  }: SongFormData) => {
    const totalSeconds = (durationMinutes || 0) * 60 + (durationSeconds || 0);

    onSubmit(
      {
        ...data,
        canvasPaths: initialData?.canvasPaths || [],
        defaultTab,
        duration: totalSeconds || undefined,
        key: (keyNote || existingNote) + (keyQuality || ''),
        language: language || undefined,
        lyricsCanvasPaths: initialData?.lyricsCanvasPaths || [],
        textNotesCanvasPaths: initialData?.textNotesCanvasPaths || [],
      },
      sheetMusicFiles?.[0],
    );
  };

  const handleAddMidiEvent = (event: Omit<MidiEvent, 'id'>) => {
    const newEvent: MidiEvent = {
      ...event,
      id: `midi-${Date.now()}`,
    };
    append(newEvent);
  };

  const handleDeleteMidiEvent = (eventId: string) => {
    const index = midiEvents.findIndex((event) => event.id === eventId);
    if (index >= 0) {
      remove(index);
    }
  };

  const handleMoveMidiEvent = (eventId: string, direction: 'up' | 'down') => {
    const index = midiEvents.findIndex((event) => event.id === eventId);
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (index >= 0 && targetIndex >= 0 && targetIndex < midiEvents.length) {
      move(index, targetIndex);
    }
  };

  const handleEditMidiEvent = (eventId: string, event: Omit<MidiEvent, 'id'>) => {
    const index = midiEvents.findIndex((item) => item.id === eventId);
    if (index >= 0) {
      update(index, {
        ...event,
        id: eventId,
      });
    }
  };

  return (
    <Page>
      <PageHeader backPath={backPath} title={title} />
      <form
        autoComplete="off"
        noValidate
        onSubmit={handleSubmit(handleFormSubmit, handleFormError)}
      >
        <Tabs
          activeTabId={selectedTab}
          getTabHref={(tabId) => `${songFormBasePath}/${tabId}${window.location.search}`}
          tabs={[
            {
              content: (
                <DetailsTab
                  calculatedMeasures={calculatedMeasures}
                  control={control}
                  errors={errors}
                  register={register}
                />
              ),
              hasError: hasDetailsErrors,
              id: 'details',
              label: 'Song details',
            },
            {
              content: <LyricsTab error={errors.lyrics} register={register('lyrics')} />,
              hasError: hasLyricsErrors,
              id: 'lyrics',
              label: 'Lyrics',
            },
            {
              content: (
                <SheetMusicFormTab
                  error={errors.sheetMusicFiles}
                  register={register('sheetMusicFiles', {
                    validate: {
                      fileType: (files) => {
                        if (!files || files.length === 0) return true;
                        const file = files[0];
                        return (
                          isSupportedSheetMusicType(file.type) || 'Please select a PDF or JPG file'
                        );
                      },
                    },
                  })}
                  setValue={setValue}
                  sheetMusicFiles={sheetMusicFiles}
                  sheetMusicFilename={sheetMusicFilename}
                />
              ),
              id: 'sheet-music',
              label: 'Sheet Music',
            },
            {
              content: <TextNotesTab register={register} />,
              id: 'text-notes',
              label: 'Text notes',
            },
            {
              content: (
                <div className="flex flex-col gap-6">
                  <MidiButtonsTab
                    instruments={instruments}
                    midiEvents={midiEvents}
                    onAddEvent={handleAddMidiEvent}
                    onDeleteEvent={handleDeleteMidiEvent}
                    onEditEvent={handleEditMidiEvent}
                    onMoveEvent={handleMoveMidiEvent}
                  />
                  <EventsTab
                    bpm={bpm}
                    cueOffsetBeats={cueOffsetBeats}
                    estimatedMeasures={calculatedMeasures}
                    events={events}
                    midiEvents={midiEvents}
                    onEventsChange={replaceEvents}
                    timeSignature={timeSignature}
                  />
                </div>
              ),
              hasError: hasEventsErrors,
              id: 'sequencer',
              label: 'Sequencer',
            },
            {
              content: <SettingsTab register={register} />,
              hasError: hasSettingsErrors,
              id: 'settings',
              label: 'Settings',
            },
          ]}
        />

        {showDrawingWarning && (
          <Alert severity="warning">
            Lyrics have changed. Your drawings may no longer align correctly with the lyrics during
            performance.
          </Alert>
        )}

        <FormActions
          backPath={backPath}
          submitLabel={initialData ? 'Save changes' : 'Create song'}
        />
      </form>
    </Page>
  );
}

import type { FC } from 'react';
import {
  useController,
  type Control,
  type FieldErrors,
  type UseFormRegister,
} from 'react-hook-form';

import { Card } from '../../../ui/Card';
import { Checkbox } from '../../../ui/Checkbox';
import { InputField } from '../../../ui/form/InputField';
import { RadioGroup } from '../../../ui/form/RadioGroup';
import { parseSpotifyTrackId } from '../../parseSpotifyTrackId';
import { parseYoutubeId } from '../../parseYoutubeId';
import type { SongFormData } from '../SongForm';
import { timeSignatureOptions } from '../timeSignatureOptions';
import { KeyPicker } from './key-picker/KeyPicker';
import { TransposeField } from './TransposeField';

type DetailsTabProps = {
  calculatedMeasures: number | null;
  control: Control<SongFormData>;
  errors: FieldErrors<SongFormData>;
  register: UseFormRegister<SongFormData>;
};

export const DetailsTab: FC<DetailsTabProps> = ({
  calculatedMeasures,
  control,
  errors,
  register,
}) => {
  const { field: keyNote, fieldState: keyNoteState } = useController({
    control,
    name: 'keyNote',
    rules: { required: 'Key is required' },
  });
  const { field: keyQuality } = useController({ control, name: 'keyQuality' });
  const { field: transpose } = useController({ control, name: 'transpose' });

  const languageOptions = [
    { label: '🇺🇸 English', value: 'en' },
    { label: '🇳🇱 Dutch', value: 'nl' },
  ];

  return (
    <Card>
      <InputField
        error={errors.artist}
        label="Artist"
        placeholder="Enter artist name"
        {...register('artist', { required: 'Artist is required' })}
        required
      />
      <InputField
        error={errors.title}
        label="Title"
        placeholder="Enter song title"
        {...register('title', { required: 'Title is required' })}
        required
      />
      <KeyPicker
        error={keyNoteState.error}
        label="Key"
        note={keyNote.value}
        onChange={(note, quality) => {
          keyNote.onChange(note);
          keyQuality.onChange(quality);
        }}
        quality={keyQuality.value}
        required
      />
      <TransposeField
        helperText="How many semitones the band plays lower (-) or higher (+) than the key above."
        label="Transpose (semitones)"
        onChange={transpose.onChange}
        value={transpose.value ?? 0}
      />
      <div>
        <Checkbox label="Transpose lyrics" {...register('transposeLyrics')} />
        <p className="mt-1 text-xs text-slate-500">
          On: the lyrics show the chords of the transposed key. Off: the lyrics stay in the key
          above, so use the transpose function of your instrument.
        </p>
      </div>
      <RadioGroup
        error={errors.timeSignature}
        label="Time signature"
        options={timeSignatureOptions}
        register={register('timeSignature')}
      />

      <div className="flex flex-col gap-6 sm:flex-row">
        <div className="space-y-2">
          <InputField
            error={errors.bpm}
            label="BPM"
            max="200"
            min="0"
            placeholder="Enter BPM (0-200)"
            {...register('bpm', {
              max: { message: 'BPM must be at most 200', value: 200 },
              min: { message: 'BPM must be at least 0', value: 0 },
              valueAsNumber: true,
            })}
            type="number"
          />
          <Checkbox label="Sync master clock of instruments" {...register('syncMasterClock')} />
          <p className="text-xs text-slate-500">
            Sends MIDI clock at this BPM to all online instruments when the song is selected.
            Instruments must be set to follow external MIDI clock.
          </p>
        </div>
        <fieldset>
          <legend className="sr-only mb-1.5 text-sm font-medium text-slate-300">Duration</legend>
          <div className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <InputField
                error={errors.durationMinutes}
                label="Minutes"
                min="0"
                placeholder="m"
                type="number"
                {...register('durationMinutes', {
                  max: { message: 'Minutes must be at most 999', value: 999 },
                  min: { message: 'Minutes must be at least 0', value: 0 },
                  valueAsNumber: true,
                })}
              />
            </div>
            <span className="mt-5 shrink-0 text-slate-400">:</span>
            <div className="min-w-0 flex-1">
              <InputField
                error={errors.durationSeconds}
                label="Seconds"
                max="59"
                min="0"
                placeholder="ss"
                type="number"
                {...register('durationSeconds', {
                  max: { message: 'Seconds must be at most 59', value: 59 },
                  min: { message: 'Seconds must be at least 0', value: 0 },
                  valueAsNumber: true,
                })}
              />
            </div>
          </div>
        </fieldset>
      </div>
      {!errors.durationMinutes && !errors.durationSeconds && calculatedMeasures !== null && (
        <p className="text-xs text-slate-500">
          ±{calculatedMeasures} measure{calculatedMeasures !== 1 ? 's' : ''}
        </p>
      )}
      <div>
        <RadioGroup label="Language" options={languageOptions} register={register('language')} />
        <p className="mt-1 text-xs text-slate-500">
          Used to announce the song title before the pre count. English when not set.
        </p>
      </div>
      <InputField
        error={errors.spotifyId}
        helperText="Paste a Spotify track link, URI or ID to play this song from Spotify."
        label="Spotify track"
        placeholder="https://open.spotify.com/track/..."
        {...register('spotifyId', {
          setValueAs: (value: string) =>
            value ? (parseSpotifyTrackId(value) ?? value) : undefined,
          validate: (value) =>
            !value ||
            parseSpotifyTrackId(value) !== undefined ||
            'Enter a valid Spotify track link',
        })}
      />
      <InputField
        error={errors.youtubeId}
        helperText="Paste a YouTube link or video ID to play the audio of this song from YouTube."
        label="YouTube"
        placeholder="https://www.youtube.com/watch?v=..."
        {...register('youtubeId', {
          setValueAs: (value: string) => (value ? (parseYoutubeId(value) ?? value) : undefined),
          validate: (value) =>
            !value || parseYoutubeId(value) !== undefined || 'Enter a valid YouTube link or ID',
        })}
      />
    </Card>
  );
};

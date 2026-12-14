import type { UseFormRegister } from 'react-hook-form';
import { Link } from 'react-router-dom';

import { cueOffsetOptions } from '../../../song-events/cueOffsetOptions';
import { Card } from '../../../ui/Card';
import { SelectField } from '../../../ui/form/SelectField';
import type { SongFormData } from '../SongForm';

type SettingsTabProps = {
  register: UseFormRegister<SongFormData>;
};

export const defaultTabOptions = [
  { label: 'Auto', value: 'auto' },
  { label: 'Lyrics', value: 'lyrics' },
  { label: 'Sheet music', value: 'sheet-music' },
  { label: 'Notes', value: 'text-notes' },
  { label: 'Sequencer', value: 'sequencer' },
];

export function SettingsTab({ register }: SettingsTabProps) {
  return (
    <Card>
      <SelectField
        helperText="When you open a song during a performance, it will automatically show the tab you select here. You can change the default tab for each song, so feel free to choose the one that best suits the content of your song.For example, if your song has PDF or image sheet music, setting the default tab to 'Sheet music' can be helpful for quick access during performances."
        label="Default tab"
        options={defaultTabOptions}
        {...register('defaultTab')}
      />
      <SelectField
        helperText={
          <>
            Overrides the global cue offset in{' '}
            <Link className="link" to="/settings/general">
              Settings → General
            </Link>{' '}
            for this song.
          </>
        }
        label="Cue offset"
        options={[{ label: 'Use global setting', value: '' }, ...cueOffsetOptions]}
        {...register('cueOffsetBeats', {
          setValueAs: (value) => (value === '' || value == null ? undefined : Number(value)),
        })}
      />
    </Card>
  );
}

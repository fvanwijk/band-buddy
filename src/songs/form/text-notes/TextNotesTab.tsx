import type { UseFormRegister } from 'react-hook-form';

import { Card } from '../../../ui/Card';
import { Checkbox } from '../../../ui/Checkbox';
import { InputField } from '../../../ui/form/InputField';
import type { SongFormData } from '../SongForm';

type TextNotesTabProps = {
  register: UseFormRegister<SongFormData>;
};

export function TextNotesTab({ register }: TextNotesTabProps) {
  return (
    <Card>
      <div className="flex flex-col gap-4">
        <Checkbox
          label="Always show notes as an alert on the song page instead of in a tab"
          {...register('alwaysShowNotes')}
        />
        <InputField
          id="notes"
          label="Notes"
          minRows={3}
          placeholder="Add notes, chord changes, or reminders..."
          {...register('notes')}
        />
      </div>
    </Card>
  );
}

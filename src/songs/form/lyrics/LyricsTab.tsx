import type { FieldError, UseFormRegisterReturn } from 'react-hook-form';

import { Card } from '../../../ui/Card';
import { InputField } from '../../../ui/form/InputField';

type LyricsTabProps = {
  error?: FieldError;
  register: UseFormRegisterReturn;
};

export function LyricsTab({ error, register }: LyricsTabProps) {
  return (
    <Card>
      <div>
        <InputField
          className="font-mono"
          id="lyrics"
          label="Chords & lyrics"
          minRows={12}
          placeholder="Enter chords and lyrics..."
          {...register}
        />
        <p className="mt-1 text-xs text-slate-500">
          💡 Chords separated by whitespace will be automatically detected
        </p>
        {error && <p className="mt-1 text-xs text-red-400">{error.message}</p>}
      </div>
    </Card>
  );
}

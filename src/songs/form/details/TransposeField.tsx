import { IconMinus, IconPlus } from '@tabler/icons-react';
import { useId } from 'react';
import type { FC } from 'react';

import { Button } from '../../../ui/Button';
import { FormLabel } from '../../../ui/form/FormLabel';
import { cn } from '../../../utils/cn';
import { formatTranspose } from '../../getDisplayedKey';

type TransposeFieldProps = {
  helperText?: string;
  label: string;
  max?: number;
  min?: number;
  onChange: (transpose: number) => void;
  value: number;
};

export const TransposeField: FC<TransposeFieldProps> = ({
  helperText,
  label,
  max = 24,
  min = -24,
  onChange,
  value,
}) => {
  const labelId = useId();

  return (
    <div>
      <FormLabel className="mb-1.5 block" id={labelId}>
        {label}
      </FormLabel>
      <div aria-labelledby={labelId} className="flex items-center gap-2" role="group">
        <Button
          disabled={value <= min}
          isIcon
          onClick={() => onChange(Math.max(min, value - 1))}
          title="Transpose down"
          type="button"
          variant="outlined"
        >
          <IconMinus className="h-4 w-4" />
        </Button>
        <span
          aria-live="polite"
          className={cn(
            'min-w-10 text-center text-sm',
            value !== 0 ? 'font-semibold text-brand-200' : 'text-slate-400',
          )}
        >
          {value === 0 ? '0' : formatTranspose(value)}
        </span>
        <Button
          disabled={value >= max}
          isIcon
          onClick={() => onChange(Math.min(max, value + 1))}
          title="Transpose up"
          type="button"
          variant="outlined"
        >
          <IconPlus className="h-4 w-4" />
        </Button>
      </div>
      {helperText && <p className="mt-1 text-xs text-slate-500">{helperText}</p>}
    </div>
  );
};

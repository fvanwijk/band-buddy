import { IconCheck } from '@tabler/icons-react';
import type { InputHTMLAttributes } from 'react';

import { cn } from '../utils/cn';

type CheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & {
  label: string;
};

export function Checkbox({ checked, className, label, onChange, ...props }: CheckboxProps) {
  return (
    <label
      className={cn(
        'flex cursor-pointer items-center gap-2 has-disabled:cursor-not-allowed has-disabled:opacity-50',
        className,
      )}
    >
      <div className="relative inline-flex">
        <input
          {...props}
          checked={checked}
          className="peer h-4 w-4 cursor-pointer appearance-none rounded border-2 border-brand-200 bg-transparent transition-colors checked:border-brand-500 checked:bg-brand-500 hover:border-brand-300"
          onChange={onChange}
          type="checkbox"
        />
        <IconCheck className="pointer-events-none absolute top-1/2 left-1/2 h-3 w-3 -translate-x-1/2 -translate-y-1/2 text-white opacity-0 transition-opacity peer-checked:opacity-100" />
      </div>
      <span className="text-sm text-slate-400">{label}</span>
    </label>
  );
}

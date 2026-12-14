import type { KeyboardEvent, ReactNode } from 'react';

import { cn } from '../../utils/cn';

export type SegmentedControlOption<T extends string> = {
  icon?: ReactNode;
  label: string;
  value: T;
};

export type SegmentedControlProps<T extends string> = {
  className?: string;
  /** Accessible name of the group */
  label: string;
  onChange: (value: T) => void;
  options: SegmentedControlOption<T>[];
  value: T;
};

/** Switches between a few exclusive options that change what is shown, like a view */
export const SegmentedControl = <T extends string>({
  className,
  label,
  onChange,
  options,
  value,
}: SegmentedControlProps<T>) => {
  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    const step = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!step) {
      return;
    }

    event.preventDefault();
    const index = options.findIndex((option) => option.value === value);
    const nextIndex = (index + step + options.length) % options.length;
    onChange(options[nextIndex].value);
    event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"]')[nextIndex]?.focus();
  };

  return (
    <div
      aria-label={label}
      className={cn(
        'inline-flex rounded-full border border-slate-600 bg-slate-800 p-0.5',
        className,
      )}
      onKeyDown={handleKeyDown}
      role="radiogroup"
    >
      {options.map((option) => {
        const isSelected = option.value === value;

        return (
          <button
            aria-checked={isSelected}
            className={cn(
              'flex items-center gap-2 rounded-full px-3 py-0.5 text-xs font-semibold tracking-[0.25em] uppercase transition-colors focus:ring-2 focus:ring-brand-400 focus:outline-none',
              isSelected
                ? 'bg-brand-400/20 text-brand-200'
                : 'text-slate-400 hover:bg-slate-700/60 hover:text-slate-200',
            )}
            key={option.value}
            onClick={() => onChange(option.value)}
            role="radio"
            tabIndex={isSelected ? 0 : -1}
            type="button"
          >
            {option.icon}
            {option.label}
          </button>
        );
      })}
    </div>
  );
};

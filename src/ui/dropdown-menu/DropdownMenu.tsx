import type { KeyboardEvent, ReactNode } from 'react';
import { useEffect, useRef, useState } from 'react';

import { cn } from '../../utils/cn';
import { Button } from '../Button';

export type DropdownMenuItem<T extends string> = {
  icon?: ReactNode;
  isDisabled?: boolean;
  label: string;
  /** Explains why an item is disabled */
  title?: string;
  value: T;
};

export type DropdownMenuProps<T extends string> = {
  /** Accessible name of the button, when it needs more context than its text */
  ariaLabel?: string;
  className?: string;
  iconStart?: ReactNode;
  items: DropdownMenuItem<T>[];
  label: string;
  onSelect: (value: T) => void;
};

/** A button that opens a menu to pick one of the items */
export const DropdownMenu = <T extends string>({
  ariaLabel,
  className,
  iconStart,
  items,
  label,
  onSelect,
}: DropdownMenuProps<T>) => {
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  const getEnabledItems = () =>
    Array.from(
      containerRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]:not(:disabled)') ?? [],
    );

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    getEnabledItems()[0]?.focus();

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !containerRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);

    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [isOpen]);

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape') {
      // A dialog around the menu must not close as well
      event.stopPropagation();
      setIsOpen(false);
      containerRef.current?.querySelector<HTMLElement>('[aria-haspopup]')?.focus();
      return;
    }

    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (!step || !isOpen) {
      return;
    }

    event.preventDefault();
    const enabledItems = getEnabledItems();
    const index = enabledItems.findIndex((item) => item === document.activeElement);
    enabledItems[(index + step + enabledItems.length) % enabledItems.length]?.focus();
  };

  return (
    <div
      ref={containerRef}
      className={cn('relative inline-block', className)}
      onKeyDown={handleKeyDown}
    >
      <Button
        aria-expanded={isOpen}
        aria-haspopup="menu"
        aria-label={ariaLabel}
        color="primary"
        iconStart={iconStart}
        onClick={() => setIsOpen((wasOpen) => !wasOpen)}
        type="button"
        variant="outlined"
      >
        {label}
      </Button>
      {isOpen && (
        <div
          aria-label={ariaLabel ?? label}
          className="absolute top-full left-0 z-60 mt-2 w-64 rounded-xl border border-slate-800 bg-slate-950 p-1 shadow-lg"
          role="menu"
        >
          {items.map((item) => (
            <button
              className="flex w-full items-center gap-2 rounded-lg px-3 py-1.5 text-left text-sm text-slate-100 hover:bg-slate-800 focus:bg-slate-800 focus:outline-none disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
              disabled={item.isDisabled}
              key={item.value}
              onClick={() => {
                setIsOpen(false);
                onSelect(item.value);
              }}
              role="menuitem"
              title={item.title}
              type="button"
            >
              {item.icon}
              {item.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
};

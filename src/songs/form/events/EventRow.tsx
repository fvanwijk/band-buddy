import type { FC, ReactNode } from 'react';

import type { SongEventIssue } from '../../../song-events/validateSongEvents';
import { DeleteButton } from '../../../ui/DeleteButton';
import { cn } from '../../../utils/cn';

type EventRowProps = {
  children: ReactNode;
  icon: ReactNode;
  issues?: SongEventIssue[];
  label: string;
  noun: string;
  onDelete: () => void;
};

// An event is a row of its type on the left, its fields in the middle and a delete button on the right
export const EventRow: FC<EventRowProps> = ({
  children,
  icon,
  issues = [],
  label,
  noun,
  onDelete,
}) => (
  <div
    aria-label={label}
    className="grid grid-cols-[auto_1fr_auto] items-start gap-3 py-4 sm:grid-cols-[180px_1fr_auto]"
    role="group"
  >
    {/* The type and the delete button are centered on the first field */}
    <h4
      className="flex h-[2.125rem] items-center gap-2 text-sm font-medium text-slate-200"
      title={label}
    >
      {icon}
      <span className="hidden sm:inline">{label}</span>
    </h4>
    <div>
      {children}
      {issues.map((issue) => (
        <p
          className={cn(
            'mt-1 text-xs',
            issue.severity === 'error' ? 'text-red-400' : 'text-amber-300',
          )}
          key={issue.code}
        >
          {issue.message}
        </p>
      ))}
    </div>
    <div className="flex h-[2.125rem] items-center">
      <DeleteButton onClick={onDelete} title={`Delete ${noun}`} />
    </div>
  </div>
);

import { IconHelp } from '@tabler/icons-react';
import type { FC, ReactNode } from 'react';
import { useId, useState } from 'react';

import { cn } from '../../utils/cn';

export type SectionHeaderProps = {
  /** Controls shown at the end of the header, like the add button of the section */
  actions?: ReactNode;
  /** Explanation of the section, shown when the help button is toggled */
  help?: ReactNode;
  title: string;
};

export const SectionHeader: FC<SectionHeaderProps> = ({ actions, help, title }) => {
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const helpId = useId();

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <h3 className="text-sm font-semibold text-slate-200">{title}</h3>
          {help && (
            <button
              aria-controls={helpId}
              aria-expanded={isHelpOpen}
              aria-label={`Help for ${title}`}
              className={cn(
                'rounded-full p-1 text-slate-400 transition hover:bg-slate-800 hover:text-slate-100',
                isHelpOpen && 'text-brand-300',
              )}
              onClick={() => setIsHelpOpen((isOpen) => !isOpen)}
              title={isHelpOpen ? 'Hide help' : 'Show help'}
              type="button"
            >
              <IconHelp className="h-4 w-4" />
            </button>
          )}
        </div>
        {actions}
      </div>
      {help && isHelpOpen && (
        <p className="text-xs text-slate-500" id={helpId}>
          {help}
        </p>
      )}
    </div>
  );
};

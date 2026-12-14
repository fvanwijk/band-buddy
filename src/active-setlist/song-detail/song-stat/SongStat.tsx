import type { ReactNode } from 'react';

type SongStatProps = {
  className?: string;
  label: string;
  value: ReactNode;
};

export function SongStat({ className, label, value }: SongStatProps) {
  return (
    <div className={className}>
      <p className="text-xs text-slate-500">{label}</p>
      <p className="font-semibold text-slate-100">{value}</p>
    </div>
  );
}

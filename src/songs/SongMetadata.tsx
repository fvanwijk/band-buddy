import { FormattedDuration } from '../active-setlist/FormattedDuration';
import { getDisplayedKey } from './getDisplayedKey';

type SongMetadataProps = {
  duration?: number;
  keyNote?: string;
  timeSignature?: string;
  transpose?: number;
  transposeLyrics?: boolean;
};

export function SongMetadata({
  duration,
  keyNote,
  timeSignature,
  transpose,
  transposeLyrics,
}: SongMetadataProps) {
  const { key, transposeLabel } = getDisplayedKey({ key: keyNote, transpose, transposeLyrics });
  const metadataParts = [
    key ? (
      <span>
        {key}
        {transposeLabel && (
          <span className="ml-0.5 font-medium text-brand-200">{transposeLabel}</span>
        )}
      </span>
    ) : null,
    timeSignature,
    duration !== undefined ? <FormattedDuration key="duration" seconds={duration} /> : null,
  ].filter(Boolean);

  return (
    <div className="flex shrink-0 items-center text-xs text-slate-400">
      {metadataParts.map((part, index) => (
        <div key={index} className="flex items-center">
          {index > 0 && <span className="px-1 text-slate-500">•</span>}
          {typeof part === 'string' ? <span>{part}</span> : part}
        </div>
      ))}
    </div>
  );
}

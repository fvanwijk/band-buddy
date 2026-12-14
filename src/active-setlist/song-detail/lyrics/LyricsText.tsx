import { Chord as TonalChord } from 'tonal';

import { cn } from '../../../utils/cn';
import { Chord } from './Chord';
import { transposeChord } from './transposeChord';

export type LyricsTextProps = {
  className?: string;
  lyrics?: string;
  songKey?: string;
  transpose?: number;
};

const normalizeChordToken = (token: string) =>
  token
    .replace(/♭/g, 'b')
    .replace(/♯/g, '#')
    .replace(/-(5|9|11|13)\b/g, 'b$1');

const isChordToken = (token: string) => {
  if (!/^[A-G]/.test(token)) return false;
  const normalized = normalizeChordToken(token);
  return !TonalChord.get(normalized).empty;
};

/** Monospaced lyrics with the chords highlighted, kept above the words they belong to */
export function LyricsText({ className, lyrics, songKey, transpose = 0 }: LyricsTextProps) {
  let spacesToConsume = 0;

  return (
    <pre
      className={cn('font-mono text-sm leading-relaxed whitespace-pre text-slate-200', className)}
    >
      {lyrics?.split(/(\s+)/).map((token, index) => {
        if (!token.trim()) {
          if (/\r|\n/.test(token)) {
            spacesToConsume = 0;
            return token;
          }

          if (spacesToConsume > 0) {
            const trimmed = token.replace(new RegExp(`^[ \\t]{0,${spacesToConsume}}`), '');
            spacesToConsume -= token.length - trimmed.length;
            return trimmed;
          }

          return token;
        }

        if (!isChordToken(token)) {
          spacesToConsume = 0;
          return token;
        }

        const transposed = transposeChord(token, transpose, songKey);
        const widthDiff = token.length - transposed.length;

        if (widthDiff < 0) {
          spacesToConsume += -widthDiff;
        }

        const trailingPadding = widthDiff > 0 ? ' '.repeat(widthDiff) : '';

        return (
          <span key={`chord-${index}`}>
            <Chord songKey={songKey} transpose={transpose}>
              {token}
            </Chord>
            {trailingPadding}
          </span>
        );
      })}
    </pre>
  );
}

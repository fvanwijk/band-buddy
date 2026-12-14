import { LyricsText } from './LyricsText';

type LyricsBlockProps = {
  lyrics?: string;
  songKey?: string;
  transpose?: number;
};

export function LyricsBlock({ lyrics, songKey, transpose = 0 }: LyricsBlockProps) {
  return (
    <div className="flex flex-1 flex-col p-6">
      <LyricsText lyrics={lyrics} songKey={songKey} transpose={transpose} />
    </div>
  );
}

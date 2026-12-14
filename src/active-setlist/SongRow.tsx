import { Link } from 'react-router-dom';

import { getDisplayedKey } from '../songs/getDisplayedKey';
import type { Song } from '../types';
import { FormattedDuration } from './FormattedDuration';
import { songChangeTriggerState } from './song-detail/song-detail-page/songChangeTrigger';
import { SongContentIndicators } from './SongContentIndicators';

type SongRowProps = {
  index: number;
  setlistSongId: string;
  setlistId?: string;
  song: Song;
};

export function SongRow({ index, setlistId, setlistSongId, song }: SongRowProps) {
  const { key, transposeLabel } = getDisplayedKey(song);
  const keyWithTranspose = [key, transposeLabel].filter(Boolean).join(' ');

  return (
    <li>
      <Link
        className="grid cursor-pointer grid-cols-[25px_4fr_75px] gap-4 px-6 py-2 text-sm text-slate-200 transition hover:bg-slate-900/80 sm:grid-cols-[25px_minmax(0,6fr)_minmax(0,2fr)_minmax(0,2fr)_minmax(0,2fr)]"
        state={songChangeTriggerState}
        to={setlistId ? `/play/${setlistId}/${setlistSongId}` : '#'}
      >
        <span className="text-right text-slate-500">{index}</span>
        <span className="flex flex-col">
          <span className="text-base font-semibold text-slate-100">{song.title}</span>
          <span className="text-xs text-slate-400">{song.artist}</span>
        </span>
        <span className="hidden items-center sm:flex">
          <SongContentIndicators song={song} />
        </span>
        <span className="hidden text-right text-sm font-semibold text-slate-100 sm:block">
          {key}
          {transposeLabel && (
            <span className="text-xs font-normal text-slate-400"> {transposeLabel}</span>
          )}
        </span>
        <span
          data-testid="song-duration"
          className="hidden text-right text-sm text-slate-400 sm:block"
        >
          {song.duration === undefined ? null : <FormattedDuration seconds={song.duration} />}
        </span>
        <span className="flex flex-col gap-0.5 text-right sm:hidden">
          <span>{keyWithTranspose}</span>
          <span className="text-xs text-slate-400">
            {song.duration === undefined ? null : <FormattedDuration seconds={song.duration} />}
          </span>
        </span>
      </Link>
    </li>
  );
}

import type { Song } from '../../../types';
import { formatDuration } from '../../../utils/duration';
import { BpmStat } from '../bpm-stat/BpmStat';
import { KeyStat } from '../key-stat/KeyStat';
import { SongStat } from '../song-stat/SongStat';

type SongStatsProps = {
  song: Song;
};

export function SongStats({ song }: SongStatsProps) {
  return (
    <div className="flex gap-3 text-right text-sm sm:gap-4" data-testid="song-stats">
      {song.bpm && <BpmStat bpm={song.bpm} song={song} />}
      {song.timeSignature && (
        <SongStat className="hidden sm:block" label="Time" value={song.timeSignature} />
      )}
      {song.duration && (
        <SongStat
          className="hidden sm:block"
          label="Duration"
          value={formatDuration(song.duration)}
        />
      )}
      {song.key && <KeyStat keyName={song.key} song={song} />}
    </div>
  );
}

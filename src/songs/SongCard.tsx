import { DeleteButton } from '../ui/DeleteButton';
import { EditButton } from '../ui/EditButton';
import { ListItem } from '../ui/ListItem';
import { StretchedLink } from '../ui/StretchedLink';
import { SongMetadata } from './SongMetadata';

type SongCardProps = {
  artist: string;
  duration?: number;
  keyNote?: string;
  onDelete: () => void;
  songId: string;
  timeSignature?: string;
  title: string;
  transpose?: number;
  transposeLyrics?: boolean;
};

export function SongCard({
  artist,
  duration,
  keyNote,
  onDelete,
  songId,
  timeSignature,
  title,
  transpose,
  transposeLyrics,
}: SongCardProps) {
  return (
    <ListItem
      actions={
        <>
          <EditButton title="Edit song" to={`/songs/edit/${songId}`} />
          <DeleteButton onClick={onDelete} />
        </>
      }
    >
      <h2 className="truncate text-sm font-semibold text-slate-100">
        <StretchedLink to={`/songs/edit/${songId}`}>{title}</StretchedLink>
      </h2>
      <p className="truncate text-xs text-slate-500">{artist}</p>
      <SongMetadata
        duration={duration}
        keyNote={keyNote}
        timeSignature={timeSignature}
        transpose={transpose}
        transposeLyrics={transposeLyrics}
      />
    </ListItem>
  );
}

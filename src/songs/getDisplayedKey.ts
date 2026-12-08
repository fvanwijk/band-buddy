import { transposeChord } from '../active-setlist/song-detail/lyrics/transposeChord';

export const formatTranspose = (transpose: number) =>
  transpose > 0 ? `+${transpose}` : `${transpose}`;

type KeySettings = {
  key?: string;
  transpose?: number;
  transposeLyrics?: boolean;
};

// Lyrics are transposed unless the song says otherwise
export const isLyricsTransposed = ({ transposeLyrics }: Pick<KeySettings, 'transposeLyrics'>) =>
  transposeLyrics ?? true;

/**
 * The key the song is played in. When the lyrics are transposed that is the transposed key.
 * Otherwise the lyrics stay in the original key and the transpose is shown next to it, as the
 * transpose function of the instrument is used.
 */
export const getDisplayedKey = ({ key, transpose = 0, transposeLyrics }: KeySettings) => {
  if (!key || transpose === 0) {
    return { key, transposeLabel: null };
  }

  if (isLyricsTransposed({ transposeLyrics })) {
    return { key: transposeChord(key, transpose, key), transposeLabel: null };
  }

  return { key, transposeLabel: formatTranspose(transpose) };
};

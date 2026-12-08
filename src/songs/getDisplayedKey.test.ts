import { describe, expect, it } from 'vite-plus/test';

import { getDisplayedKey, isLyricsTransposed } from './getDisplayedKey';

describe('getDisplayedKey', () => {
  it('shows the transposed key when the lyrics are transposed', () => {
    expect(getDisplayedKey({ key: 'C', transpose: -1, transposeLyrics: true })).toEqual({
      key: 'B',
      transposeLabel: null,
    });
  });

  it('shows the original key with the transpose when the lyrics are not transposed', () => {
    expect(getDisplayedKey({ key: 'C', transpose: -1, transposeLyrics: false })).toEqual({
      key: 'C',
      transposeLabel: '-1',
    });
    expect(getDisplayedKey({ key: 'C', transpose: 2, transposeLyrics: false }).transposeLabel).toBe(
      '+2',
    );
  });

  it('transposes the lyrics by default', () => {
    expect(isLyricsTransposed({})).toBe(true);
    expect(getDisplayedKey({ key: 'C#', transpose: -1 }).key).toBe('C');
  });

  it('keeps minor keys and spells them with the fewest accidentals', () => {
    expect(getDisplayedKey({ key: 'F#m', transpose: -1 }).key).toBe('Fm');
  });

  it('shows the key as is without a transpose', () => {
    expect(getDisplayedKey({ key: 'Bb', transpose: 0, transposeLyrics: false })).toEqual({
      key: 'Bb',
      transposeLabel: null,
    });
    expect(getDisplayedKey({})).toEqual({ key: undefined, transposeLabel: null });
  });
});

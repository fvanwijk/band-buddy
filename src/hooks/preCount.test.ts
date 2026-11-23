import { describe, expect, it } from 'vite-plus/test';

import { getPreCountBeats, getPreCountWord } from './preCount';

describe('preCount', () => {
  it('lasts two measures in simple meters and one in compound meters', () => {
    expect(getPreCountBeats(4)).toBe(8);
    expect(getPreCountBeats(2, 3)).toBe(2);
    expect(getPreCountBeats(3, 3)).toBe(3);
  });

  it('says "one, two, one two three four" in 4/4', () => {
    const words = Array.from({ length: 8 }, (_, beat) => getPreCountWord(beat, 4));

    expect(words).toEqual(['one', null, 'two', null, 'one', 'two', 'three', 'four']);
  });

  it('counts each subdivision of one measure in 6/8', () => {
    const words = Array.from({ length: 6 }, (_, beat) => getPreCountWord(beat, 2, 3));

    expect(words).toEqual(['one', 'two', 'three', 'four', 'five', 'six']);
  });

  it('counts all subdivisions in 9/8 and 12/8', () => {
    expect(Array.from({ length: 9 }, (_, beat) => getPreCountWord(beat, 3, 3))).toEqual([
      'one',
      'two',
      'three',
      'four',
      'five',
      'six',
      'seven',
      'eight',
      'nine',
    ]);
    expect(getPreCountWord(11, 4, 3)).toBe('twelve');
  });

  it('only speaks recorded words in other longer measures', () => {
    const words = Array.from({ length: 5 }, (_, beat) => getPreCountWord(beat + 5, 5));

    expect(words).toEqual(['one', 'two', 'three', 'four', null]);
  });

  it('counts both measures in 3/4', () => {
    const words = Array.from({ length: 6 }, (_, beat) => getPreCountWord(beat, 3));

    expect(words).toEqual(['one', 'two', 'three', 'one', 'two', 'three']);
  });
});

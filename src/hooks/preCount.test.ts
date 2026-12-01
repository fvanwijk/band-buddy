import { describe, expect, it } from 'vite-plus/test';

import { getPreCountBeats, getPreCountWord } from './preCount';

describe('preCount', () => {
  it('lasts two measures in both simple and compound meters', () => {
    expect(getPreCountBeats(4)).toBe(8);
    expect(getPreCountBeats(2)).toBe(4);
    expect(getPreCountBeats(3)).toBe(6);
  });

  it('says "one, two, one two three four" in 4/4', () => {
    const words = Array.from({ length: 8 }, (_, beat) => getPreCountWord(beat, 4));

    expect(words).toEqual(['one', null, 'two', null, 'one', 'two', 'three', 'four']);
  });

  it('speaks only the dotted-quarter beats across two 6/8 measures', () => {
    const words = Array.from({ length: 12 }, (_, beat) => getPreCountWord(beat, 2, 3));

    expect(words).toEqual([
      'one',
      null,
      null,
      'two',
      null,
      null,
      'three',
      null,
      null,
      'four',
      null,
      null,
    ]);
  });

  it('speaks each dotted-quarter beat across two measures in 9/8 and 12/8', () => {
    expect(Array.from({ length: 18 }, (_, beat) => getPreCountWord(beat, 3, 3))).toEqual([
      'one',
      null,
      null,
      'two',
      null,
      null,
      'three',
      null,
      null,
      'four',
      null,
      null,
      'five',
      null,
      null,
      'six',
      null,
      null,
    ]);
    expect(getPreCountWord(21, 4, 3)).toBe('eight');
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

import { describe, expect, it } from 'vite-plus/test';

import { calculateMeasures } from './measures';

describe('calculateMeasures', () => {
  it('counts compound eighth-note meters as dotted-quarter beats', () => {
    expect(calculateMeasures(60, 60, '6/8')).toBe(30);
  });

  it('returns null for an invalid time signature', () => {
    expect(calculateMeasures(60, 60, 'x/8')).toBeNull();
  });
});

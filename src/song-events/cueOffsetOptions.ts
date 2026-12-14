const MAX_CUE_OFFSET_BEATS = 8;

export const cueOffsetOptions = Array.from({ length: MAX_CUE_OFFSET_BEATS + 1 }, (_, beats) => ({
  label:
    beats === 0
      ? 'On the beat (0)'
      : `${beats} ${beats === 1 ? 'beat' : 'beats'} earlier (-${beats})`,
  value: String(-beats),
}));

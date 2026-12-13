import { createContext, useContext, useSyncExternalStore } from 'react';

export type PlaybackPosition = { beat: number; measure: number };

export type PlaybackPositionStore = {
  getSnapshot: () => PlaybackPosition | null;
  set: (position: PlaybackPosition | null) => void;
  subscribe: (listener: () => void) => () => void;
};

// The position changes every beat. It is kept outside of React state so that only the components
// that show it render on a beat, and not the whole song page.
export const createPlaybackPositionStore = (): PlaybackPositionStore => {
  let position: PlaybackPosition | null = null;
  const listeners = new Set<() => void>();

  return {
    getSnapshot: () => position,
    set: (next) => {
      if (next?.beat === position?.beat && next?.measure === position?.measure) {
        return;
      }

      position = next;
      listeners.forEach((listener) => listener());
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
};

export const PlaybackPositionContext = createContext<PlaybackPositionStore>(
  createPlaybackPositionStore(),
);

/** The measure and beat the metronome is at, or null while it is not running */
export const usePlaybackPosition = () => {
  const store = useContext(PlaybackPositionContext);

  return useSyncExternalStore(store.subscribe, store.getSnapshot);
};

export const useSetPlaybackPosition = () => useContext(PlaybackPositionContext).set;

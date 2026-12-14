import { createContext, useContext } from 'react';

type StickyToolsSlotContextValue = {
  /** Element in the sticky row next to the metronome controls where the drawing tools are rendered, if any */
  toolsSlot: HTMLElement | null;
};

export const StickyToolsSlotContext = createContext<StickyToolsSlotContextValue>({
  toolsSlot: null,
});

export const useStickyToolsSlot = () => useContext(StickyToolsSlotContext);

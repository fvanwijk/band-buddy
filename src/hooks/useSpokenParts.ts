import { useCallback, useEffect, useRef } from 'react';

import { speakText } from './speakText';
import type { SpeechLanguage } from './speechVoices';

const PAUSE_AFTER_SPEECH_MS = 500;

export type SpokenPart = {
  language?: SpeechLanguage;
  text: string;
  /** URI of the preferred voice, the language's default voice is used when it's unavailable */
  voiceURI?: string;
  /** Volume (0-100) */
  volume: number;
};

/**
 * Speaks parts one after the other, and calls onDone after a short pause when the last one is
 * spoken. Speaking again, `cancel` and unmounting stop what is being spoken without calling onDone.
 */
export const useSpokenParts = () => {
  const cancelRef = useRef<(() => void) | null>(null);

  const cancel = useCallback(() => {
    cancelRef.current?.();
    cancelRef.current = null;
  }, []);

  const speak = useCallback(
    (parts: SpokenPart[], onDone: () => void) => {
      cancel();
      let cancelPart = () => {};
      let isCancelled = false;
      let timeoutId: number | undefined;
      cancelRef.current = () => {
        isCancelled = true;
        cancelPart();
        window.clearTimeout(timeoutId);
      };

      const speakPart = (index: number) => {
        if (index >= parts.length) {
          timeoutId = window.setTimeout(() => {
            cancelRef.current = null;
            onDone();
          }, PAUSE_AFTER_SPEECH_MS);
          return;
        }

        const { text, ...options } = parts[index];
        cancelPart = speakText(text, {
          ...options,
          onDone: () => {
            if (!isCancelled) {
              speakPart(index + 1);
            }
          },
        });
      };
      speakPart(0);
    },
    [cancel],
  );

  useEffect(() => cancel, [cancel]);

  return { cancel, speak };
};

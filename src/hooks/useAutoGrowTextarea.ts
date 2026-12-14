import { useCallback, useLayoutEffect, useRef } from 'react';

/**
 * Grows a textarea with its content. The height never drops below the natural
 * height set via `rows`, so `rows` acts as the minimum.
 */
export const useAutoGrowTextarea = (enabled: boolean) => {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  const resize = useCallback(() => {
    const element = ref.current;
    if (!element) return;

    element.style.height = 'auto';
    const borderHeight = element.offsetHeight - element.clientHeight;
    element.style.height = `${Math.max(element.offsetHeight, element.scrollHeight + borderHeight)}px`;
  }, []);

  useLayoutEffect(() => {
    const element = ref.current;
    if (!enabled || !element) return;

    resize();
    element.addEventListener('input', resize);

    // Re-measure when the width changes (text rewraps) or the element becomes visible
    let lastWidth = element.offsetWidth;
    const observer = new ResizeObserver(() => {
      if (element.offsetWidth !== lastWidth) {
        lastWidth = element.offsetWidth;
        resize();
      }
    });
    observer.observe(element);

    return () => {
      element.removeEventListener('input', resize);
      observer.disconnect();
      element.style.height = '';
    };
  }, [enabled, resize]);

  return { ref, resize };
};

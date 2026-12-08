/**
 * Suppresses the context menu that a long press opens on touch devices, while a right click with
 * a mouse still opens it. Returns a function that removes the listeners.
 */
export const disableTouchContextMenu = (target: Document = document) => {
  let lastPointerType = '';

  const handlePointerDown = (event: PointerEvent) => {
    lastPointerType = event.pointerType;
  };

  const handleContextMenu = (event: MouseEvent) => {
    // Chrome reports the pointer type on the event itself, other browsers only on the preceding
    // pointerdown
    const pointerType = (event as Partial<PointerEvent>).pointerType || lastPointerType;
    if (pointerType === 'touch') {
      event.preventDefault();
    }
  };

  target.addEventListener('pointerdown', handlePointerDown, { capture: true, passive: true });
  target.addEventListener('contextmenu', handleContextMenu, { capture: true });

  return () => {
    target.removeEventListener('pointerdown', handlePointerDown, { capture: true });
    target.removeEventListener('contextmenu', handleContextMenu, { capture: true });
  };
};

import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it } from 'vite-plus/test';

import { disableTouchContextMenu } from './disableTouchContextMenu';

describe('disableTouchContextMenu', () => {
  let removeListeners: () => void;
  let wasPrevented: boolean | undefined;

  const recordContextMenu = (event: Event) => {
    wasPrevented = event.defaultPrevented;
  };

  beforeEach(() => {
    wasPrevented = undefined;
    removeListeners = disableTouchContextMenu();
    document.addEventListener('contextmenu', recordContextMenu);
  });

  afterEach(() => {
    removeListeners();
    document.removeEventListener('contextmenu', recordContextMenu);
  });

  it('prevents the context menu after a touch', async () => {
    const user = userEvent.setup();

    await user.pointer({ keys: '[TouchA>]', target: document.body });
    document.body.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));

    expect(wasPrevented).toBe(true);
  });

  it('allows the context menu on a right click', async () => {
    const user = userEvent.setup();

    await user.pointer({ keys: '[MouseRight]', target: document.body });

    expect(wasPrevented).toBe(false);
  });

  it('stops preventing after the listeners are removed', async () => {
    const user = userEvent.setup();
    removeListeners();

    await user.pointer({ keys: '[TouchA>]', target: document.body });
    document.body.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));

    expect(wasPrevented).toBe(false);
  });
});

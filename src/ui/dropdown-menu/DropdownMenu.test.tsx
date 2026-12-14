import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';

import { Dialog } from '../Dialog';
import { DropdownMenu, type DropdownMenuProps } from './DropdownMenu';

describe('DropdownMenu', () => {
  const renderComponent = (props: Partial<DropdownMenuProps<string>> = {}) =>
    render(
      <DropdownMenu
        items={[
          { label: 'Cue', value: 'cue' },
          { isDisabled: true, label: 'Marker', title: 'Not here', value: 'marker' },
          { label: 'Text', value: 'text' },
        ]}
        label="Add event"
        onSelect={() => {}}
        {...props}
      />,
    );

  it('opens the menu, selects an item and closes', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    renderComponent({ onSelect });

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Add event' }));
    await user.click(screen.getByRole('menuitem', { name: 'Text' }));

    expect(onSelect).toHaveBeenCalledWith('text');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('disables items, with the reason as title', async () => {
    const user = userEvent.setup();
    renderComponent();

    await user.click(screen.getByRole('button', { name: 'Add event' }));

    expect(screen.getByRole('menuitem', { name: 'Marker' })).toBeDisabled();
    expect(screen.getByRole('menuitem', { name: 'Marker' })).toHaveAttribute('title', 'Not here');
  });

  it('moves focus over the enabled items with the arrow keys', async () => {
    const user = userEvent.setup();
    renderComponent();

    await user.click(screen.getByRole('button', { name: 'Add event' }));
    expect(screen.getByRole('menuitem', { name: 'Cue' })).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Text' })).toHaveFocus();

    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Cue' })).toHaveFocus();
  });

  it('closes with Escape and when clicking outside, without closing a dialog around it', async () => {
    const user = userEvent.setup();
    const onClose = vi.fn();
    render(
      <Dialog onClose={onClose} open title="Beat">
        <DropdownMenu
          items={[{ label: 'Cue', value: 'cue' }]}
          label="Add event"
          onSelect={vi.fn()}
        />
      </Dialog>,
    );

    await user.click(screen.getByRole('button', { name: 'Add event' }));
    await user.keyboard('{Escape}');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add event' })).toHaveFocus();
    expect(onClose).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: 'Add event' }));
    await user.click(screen.getByRole('heading', { name: 'Beat' }));

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });
});

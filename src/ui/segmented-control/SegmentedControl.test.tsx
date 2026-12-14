import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';

import { SegmentedControl, type SegmentedControlProps } from './SegmentedControl';

describe('SegmentedControl', () => {
  const renderComponent = (props: Partial<SegmentedControlProps<string>> = {}) =>
    render(
      <SegmentedControl
        label="View"
        onChange={() => {}}
        options={[
          { label: 'Timeline', value: 'timeline' },
          { label: 'List', value: 'list' },
        ]}
        value="timeline"
        {...props}
      />,
    );

  it('marks the selected option', () => {
    renderComponent({ value: 'list' });

    expect(screen.getByRole('radiogroup', { name: 'View' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'List' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Timeline' })).not.toBeChecked();
  });

  it('selects an option when it is clicked', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderComponent({ onChange });

    await user.click(screen.getByRole('radio', { name: 'List' }));

    expect(onChange).toHaveBeenCalledWith('list');
  });

  it('moves the selection with the arrow keys and wraps around', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    renderComponent({ onChange });

    screen.getByRole('radio', { name: 'Timeline' }).focus();
    await user.keyboard('{ArrowRight}');
    expect(onChange).toHaveBeenLastCalledWith('list');
    expect(screen.getByRole('radio', { name: 'List' })).toHaveFocus();

    await user.keyboard('{ArrowLeft}');
    expect(onChange).toHaveBeenLastCalledWith('list');
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vite-plus/test';

import { SectionHeader, type SectionHeaderProps } from './SectionHeader';

describe('SectionHeader', () => {
  const renderComponent = (props: Partial<SectionHeaderProps> = {}) =>
    render(<SectionHeader title="Events" {...props} />);

  it('shows the help only after the help button is clicked, and hides it again', async () => {
    const user = userEvent.setup();
    renderComponent({ help: 'Events happen at a beat.' });

    const button = screen.getByRole('button', { name: 'Help for Events' });
    expect(button).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText('Events happen at a beat.')).not.toBeInTheDocument();

    await user.click(button);

    expect(button).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByText('Events happen at a beat.')).toBeInTheDocument();

    await user.click(button);

    expect(screen.queryByText('Events happen at a beat.')).not.toBeInTheDocument();
  });

  it('has no help button without help', () => {
    renderComponent({ actions: <button type="button">Add</button> });

    expect(screen.queryByRole('button', { name: /Help/ })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add' })).toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useParams } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { Tabs } from './Tabs';

const TestTabs = () => {
  const { tab = 'one' } = useParams<{ tab?: string }>();

  return (
    <Tabs
      activeTabId={tab}
      getTabHref={(tabId) => `/${tabId}`}
      tabs={[
        { content: 'Content one', id: 'one', label: 'One' },
        { content: 'Content two', id: 'two', label: 'Two' },
      ]}
    />
  );
};

describe('Tabs', () => {
  const renderComponent = () =>
    render(
      <MemoryRouter initialEntries={['/one']}>
        <Routes>
          <Route element={<TestTabs />} path="/:tab" />
        </Routes>
      </MemoryRouter>,
    );

  it('renders tabs as links', () => {
    renderComponent();

    expect(screen.getByRole('tab', { name: 'Two' })).toHaveAttribute('href', '/two');
  });

  it('navigates on click', async () => {
    const user = userEvent.setup();
    renderComponent();

    await user.click(screen.getByRole('tab', { name: 'Two' }));

    expect(screen.getByRole('tab', { name: 'Two', selected: true })).toBeInTheDocument();
    expect(screen.getByText('Content two')).toBeInTheDocument();
  });

  it.each(['{Enter}', ' '])('navigates when pressing %j on a focused tab', async (key) => {
    const user = userEvent.setup();
    renderComponent();

    await user.keyboard('{Tab}{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Two' })).toHaveFocus();
    await user.keyboard(key);

    expect(screen.getByRole('tab', { name: 'Two', selected: true })).toBeInTheDocument();
    expect(screen.getByText('Content two')).toBeInTheDocument();
  });
});

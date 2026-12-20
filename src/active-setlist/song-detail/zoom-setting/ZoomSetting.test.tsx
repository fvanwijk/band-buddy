import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vite-plus/test';

import { ZoomSetting } from './ZoomSetting';

describe('ZoomSetting', () => {
  const renderComponent = (props: Partial<Parameters<typeof ZoomSetting>[0]> = {}) =>
    render(
      <ZoomSetting
        ariaLabel="Zoom"
        heading="Zoom thing"
        max={2}
        min={0.5}
        onZoomChange={() => {}}
        resetTitle="Reset zoom to 1×"
        zoom={1}
        {...props}
      />,
    );

  it('renders heading, zoom ratio and range labels', () => {
    renderComponent({ zoom: 1.25 });

    expect(screen.getByText('Zoom thing')).toBeInTheDocument();
    expect(screen.getByText('1.25×')).toBeInTheDocument();
    expect(screen.getByText('0.5×')).toBeInTheDocument();
    expect(screen.getByText('2×')).toBeInTheDocument();
  });

  it('calls onZoomChange when slider changes', () => {
    const onZoomChange = vi.fn();
    renderComponent({ onZoomChange });

    fireEvent.change(screen.getByRole('slider', { name: 'Zoom' }), { target: { value: '1.4' } });

    expect(onZoomChange).toHaveBeenCalledWith(1.4);
  });

  it('shows and uses reset button when zoom is not default', async () => {
    const onZoomChange = vi.fn();
    const user = userEvent.setup();
    renderComponent({ onZoomChange, zoom: 1.4 });

    await user.click(screen.getByTitle('Reset zoom to 1×'));

    expect(onZoomChange).toHaveBeenCalledWith(1);
  });

  it('hides reset button when zoom is default', () => {
    renderComponent();

    expect(screen.queryByTitle('Reset zoom to 1×')).not.toBeInTheDocument();
  });
});

import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vite-plus/test';

import { SheetMusicViewer } from './SheetMusicViewer';

describe('SheetMusicViewer', () => {
  beforeEach(() => {
    URL.createObjectURL = vi.fn(() => 'blob:sheet-music');
    URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders a JPEG as an image', async () => {
    render(<SheetMusicViewer file={new File(['jpeg'], 'score.jpg', { type: 'image/jpeg' })} />);

    expect(await screen.findByRole('img', { name: 'Sheet music' })).toHaveAttribute(
      'src',
      'blob:sheet-music',
    );
  });

  it('does not render an image for a PDF', () => {
    render(<SheetMusicViewer file={new File(['pdf'], 'score.pdf', { type: 'application/pdf' })} />);

    expect(screen.queryByRole('img')).not.toBeInTheDocument();
  });
});

// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ErrorScreen from '@/app/error';
import NotFound from '@/app/not-found';

describe('fallback screens', () => {
  it('points a lost visitor back to the dashboard', () => {
    render(<NotFound />);
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Go to dashboard' })).toHaveAttribute('href', '/dashboard');
  });

  it('offers a retry after a crash without showing the error text', async () => {
    const retry = vi.fn();
    render(<ErrorScreen error={new Error('secret detail')} retry={retry} />);
    expect(screen.queryByText(/secret detail/)).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(retry).toHaveBeenCalled();
  });
});

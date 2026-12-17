import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { LoadingNoticeVariant } from '../../../enums/loadingNoticeVariant';
import { LoadingNotice } from '../LoadingNotice';

describe(LoadingNotice.name, () => {
  it('announces the message as a status', () => {
    render(<LoadingNotice message="Loading things..." />);

    expect(screen.getByRole('status')).toHaveTextContent('Loading things...');
  });

  it('does not show a progress bar that would claim a percentage', () => {
    render(<LoadingNotice message="Loading things..." />);

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
  });

  it('shows the hint under the message when there is one', () => {
    render(<LoadingNotice message="Loading things..." hint="This can take a moment." />);

    expect(screen.getByRole('status')).toHaveTextContent('This can take a moment.');
  });

  it('shows no hint when none is given', () => {
    render(<LoadingNotice message="Loading things..." />);

    expect(screen.getByRole('status')).toHaveTextContent(/^Loading things\.\.\.$/);
  });

  it('applies the given class name to the status row', () => {
    render(<LoadingNotice className="p-10" message="Loading things..." />);

    expect(screen.getByRole('status')).toHaveClass('p-10');
  });

  it('is a plain data card, not a glowing panel, in the card variant', () => {
    const { container } = render(
      <LoadingNotice message="Loading things..." variant={LoadingNoticeVariant.CARD} />,
    );

    expect(screen.getByRole('status')).toHaveClass('data-card');
    expect(container.querySelector('.hud-glow')).toBeNull();
  });

  it('is a single muted status row, without a card or panel, in the inline variant', () => {
    const { container } = render(
      <LoadingNotice
        className="px-5"
        message="Loading rows..."
        variant={LoadingNoticeVariant.INLINE}
      />,
    );

    expect(screen.getByRole('status')).toHaveTextContent(/^Loading rows\.\.\.$/);
    expect(screen.getByRole('status')).toHaveClass('px-5');
    expect(screen.getByRole('status')).not.toHaveClass('data-card');
    expect(container.querySelector('.hud-glow')).toBeNull();
  });

  it('names the status with the given label', () => {
    render(<LoadingNotice label="Finding the pump" message="Loading things..." />);

    expect(screen.getByRole('status', { name: 'Finding the pump' })).toBeInTheDocument();
  });
});

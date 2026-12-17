import { TooltipProvider } from '@cognite/aura/components/tooltip';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { ActionHint } from '../ActionHint';

describe(ActionHint.name, () => {
  it('describes the action with the hint for assistive technology', () => {
    renderHint('No P&ID shows this asset.');

    expect(screen.getByRole('button', { name: 'Show' })).toHaveAccessibleDescription(
      'No P&ID shows this asset.',
    );
  });

  it('shows the hint as a tooltip on hover, also over a disabled action', async () => {
    const user = userEvent.setup();

    renderHint('No P&ID shows this asset.');
    await user.hover(screen.getByRole('button', { name: 'Show' }).parentElement ?? document.body);

    await waitFor(() => expect(screen.getAllByText('No P&ID shows this asset.')).toHaveLength(2));
  });

  it('adds no description when there is no hint', () => {
    renderHint(undefined);

    expect(screen.getByRole('button', { name: 'Show' })).not.toHaveAttribute('aria-describedby');
  });

  it('places its wrapper with the given class', () => {
    renderHint(undefined, 'col-span-2');

    expect(screen.getByRole('button', { name: 'Show' }).parentElement).toHaveClass('col-span-2');
  });
});

function renderHint(hint: string | undefined, className?: string) {
  return render(
    <TooltipProvider delayDuration={0}>
      <ActionHint hint={hint} className={className}>
        {(hintId) => (
          <button type="button" disabled={hint !== undefined} aria-describedby={hintId}>
            Show
          </button>
        )}
      </ActionHint>
    </TooltipProvider>,
  );
}

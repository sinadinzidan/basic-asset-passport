import { TooltipProvider } from '@cognite/aura/components/tooltip';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { StatusTone } from '../../../enums/statusTone';
import { StatusIcon } from '../StatusIcon';

const TOOLTIP_WAIT_MS = 3000;

describe(StatusIcon.name, () => {
  it.each([
    [StatusTone.ACTIVE, 'active'],
    [StatusTone.WARNING, 'warning'],
    [StatusTone.NEUTRAL, 'neutral'],
  ])('names the status and marks its %s tone', (tone, dataTone) => {
    renderIcon('Operating', tone);

    expect(screen.getByRole('img', { name: 'Operating' })).toHaveAttribute('data-tone', dataTone);
  });

  it('shows the status on hover', async () => {
    renderIcon('Under maintenance', StatusTone.WARNING);

    await userEvent.hover(screen.getByRole('img', { name: 'Under maintenance' }));

    expect(
      await screen.findByText('Under maintenance', {}, { timeout: TOOLTIP_WAIT_MS }),
    ).toBeInTheDocument();
  });

  it('shows nothing for a blank status', () => {
    const { container } = renderIcon('  ', StatusTone.NEUTRAL);

    expect(container).toBeEmptyDOMElement();
  });
});

function renderIcon(status: string, tone: StatusTone) {
  return render(<StatusIcon status={status} tone={tone} />, { wrapper: TooltipProvider });
}

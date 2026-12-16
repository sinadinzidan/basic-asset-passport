import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import { TwinCanvas } from '../../../../enums/twinCanvas';
import { TwinCanvasSwitch } from '../TwinCanvasSwitch';

describe(TwinCanvasSwitch.name, () => {
  it('shows the 3D canvas by default', () => {
    render(<TwinCanvasSwitch />, { wrapper: makeThreeDWrapper() });

    expect(screen.getByRole('tab', { name: '3D' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'P&ID' })).toHaveAttribute('aria-selected', 'false');
  });

  it('switches to the P&ID canvas', async () => {
    const user = userEvent.setup();
    const store = makeNavigationStore();

    render(<TwinCanvasSwitch />, { wrapper: makeThreeDWrapper({ store }) });
    await user.click(screen.getByRole('tab', { name: 'P&ID' }));

    expect(store.getState().navigationState.twinCanvas).toBe(TwinCanvas.PID);
  });
});

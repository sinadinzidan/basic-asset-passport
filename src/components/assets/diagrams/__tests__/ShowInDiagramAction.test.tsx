import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeThreeDWrapper, type ThreeDTestOptions } from '../../../../__mocks__/ThreeDTestWrapper';
import type { AssetIdentifier } from '../../../../types/asset';
import { ShowInDiagramAction } from '../ShowInDiagramAction';

const ASSET = { space: 'reg', externalId: 'FLOC-1' };
const DIAGRAM = {
  key: 'files:PID-1',
  file: { space: 'files', externalId: 'PID-1' },
  name: 'P&ID 1',
  pages: [2],
};

describe(ShowInDiagramAction.name, () => {
  it('is disabled, with the reason, while no P&ID shows the asset', async () => {
    renderAction();

    const button = screen.getByRole('button', { name: 'Show in P&ID' });

    await waitFor(() =>
      expect(button).toHaveAccessibleDescription('This asset is not on any P&ID.'),
    );
    expect(button).toBeDisabled();
  });

  it('opens the first P&ID of the assets on its page', async () => {
    // Arrange
    const user = userEvent.setup();
    const store = makeNavigationStore();
    const findAssetDiagrams = vi.fn(() => Promise.resolve([DIAGRAM]));

    renderAction({ store, diagramRepository: { findAssetDiagrams } });
    const button = screen.getByRole('button', { name: 'Show in P&ID' });

    await waitFor(() => expect(button).toBeEnabled());

    // Act
    await user.click(button);

    // Assert
    expect(await screen.findByRole('dialog', { name: 'P&ID 1' })).toBeInTheDocument();
    expect(store.getState().navigationState.twinDiagram).toEqual({ ...DIAGRAM.file, page: 2 });
    expect(findAssetDiagrams).toHaveBeenCalledWith([ASSET]);
  });

  it('takes the given class for its place in a layout', () => {
    renderAction({}, [ASSET], 'col-span-2');

    expect(screen.getByRole('button', { name: 'Show in P&ID' }).parentElement).toHaveClass(
      'w-full',
      'col-span-2',
    );
  });
});

function renderAction(
  options: ThreeDTestOptions = {},
  assets: AssetIdentifier[] = [ASSET],
  className?: string,
) {
  return render(<ShowInDiagramAction assets={assets} assetName="Pump 1" className={className} />, {
    wrapper: makeThreeDWrapper(options),
  });
}

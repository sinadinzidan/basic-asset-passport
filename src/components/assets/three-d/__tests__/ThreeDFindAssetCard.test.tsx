import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeThreeDWrapper, type ThreeDTestOptions } from '../../../../__mocks__/ThreeDTestWrapper';
import { FindAssetStatus } from '../../../../enums/findAssetStatus';
import { ThreeDFindAssetCard } from '../ThreeDFindAssetCard';

const ASSET = { space: 'reg', externalId: 'FLOC-7' };
const DIAGRAM = {
  key: 'files:PID-1',
  file: { space: 'files', externalId: 'PID-1' },
  name: 'P&ID 1',
  pages: [1],
};

describe(ThreeDFindAssetCard.name, () => {
  it('says it is finding the asset in the 3D scene', () => {
    renderCard(FindAssetStatus.FINDING);

    expect(screen.getByRole('status', { name: 'Finding the asset in 3D' })).toHaveTextContent(
      'Finding Gas Compressor 7 in the 3D scene…',
    );
    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('says the asset is not in the scene and offers its P&ID', async () => {
    const findAssetDiagrams = vi.fn(() => Promise.resolve([DIAGRAM]));

    renderCard(FindAssetStatus.NOT_FOUND, { diagramRepository: { findAssetDiagrams } });

    expect(
      screen.getByText('Gas Compressor 7 is not contextualized in the open 3D scene.'),
    ).toBeVisible();
    await waitFor(() => expect(screen.getByRole('button', { name: 'Show in P&ID' })).toBeEnabled());
    expect(findAssetDiagrams).toHaveBeenCalledWith([ASSET]);
  });

  it('cannot show a P&ID for an asset that is on none', async () => {
    renderCard(FindAssetStatus.NOT_FOUND);

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Show in P&ID' })).toHaveAttribute(
        'title',
        'This asset is not on any P&ID.',
      ),
    );
    expect(screen.getByRole('button', { name: 'Show in P&ID' })).toBeDisabled();
  });

  it('opens the asset page or closes', async () => {
    const onOpenAsset = vi.fn();
    const onClose = vi.fn();

    renderCard(FindAssetStatus.NOT_FOUND, {}, { onOpenAsset, onClose });
    await userEvent.click(screen.getByRole('button', { name: 'Open asset' }));
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onOpenAsset).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });
});

function renderCard(
  status: FindAssetStatus,
  options: ThreeDTestOptions = {},
  handlers: { onOpenAsset?: () => void; onClose?: () => void } = {},
) {
  return render(
    <ThreeDFindAssetCard
      asset={ASSET}
      name="Gas Compressor 7"
      status={status}
      onOpenAsset={handlers.onOpenAsset ?? vi.fn()}
      onClose={handlers.onClose ?? vi.fn()}
    />,
    { wrapper: makeThreeDWrapper(options) },
  );
}

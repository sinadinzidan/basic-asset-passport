import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';

import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import { TwinCanvas } from '../../../../enums/twinCanvas';
import type { AssetDiagram } from '../../../../types/assetDiagram';
import { AddAssetDiagramsButton } from '../AddAssetDiagramsButton';

const PUMP = { space: 'asset-space', externalId: 'PUMP-1' };
const DIAGRAM: AssetDiagram = {
  key: 'file-space:PID-100',
  file: { space: 'file-space', externalId: 'PID-100' },
  name: 'PID-100',
  pages: [1],
};

describe(AddAssetDiagramsButton.name, () => {
  it('is not offered while the 3D canvas is shown', () => {
    render(<AddAssetDiagramsButton asset={PUMP} name="Pump 1" />, {
      wrapper: makeThreeDWrapper(),
    });

    expect(screen.queryByRole('button')).not.toBeInTheDocument();
  });

  it('adds the P&IDs of the asset to the canvas', async () => {
    const user = userEvent.setup();
    const store = makeNavigationStore({ twinCanvas: TwinCanvas.PID });

    render(<AddAssetDiagramsButton asset={PUMP} name="Pump 1" />, {
      wrapper: makeThreeDWrapper({
        store,
        diagramRepository: { findAssetDiagrams: () => Promise.resolve([DIAGRAM]) },
      }),
    });
    await user.click(screen.getByRole('button', { name: 'Add P&IDs of Pump 1 to the canvas' }));

    await waitFor(() =>
      expect(store.getState().navigationState.twinCanvasDiagrams).toEqual([
        { space: 'file-space', externalId: 'PID-100', pages: [1] },
      ]),
    );
  });
});

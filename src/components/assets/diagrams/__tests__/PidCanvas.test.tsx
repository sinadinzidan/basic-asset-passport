import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeThreeDWrapper, type ThreeDTestOptions } from '../../../../__mocks__/ThreeDTestWrapper';
import type { CogniteFileViewer } from '../../../../cognite-file-viewer';
import type { OverlayRenderInfo } from '../../../../cognite-file-viewer/types';
import type { SceneAssetKeys } from '../../../../hooks/assets/three-d/view-models/useThreeDAssetListViewModel';
import { UseIsOnScreenContext } from '../../../../hooks/general/useIsOnScreen';
import type { AssetIdentifier } from '../../../../types/asset';
import type { AssetDiagram, DiagramDrawing } from '../../../../types/assetDiagram';
import { DocumentViewerContext } from '../../documents/documentViewerContext';
import { PidCanvas } from '../PidCanvas';

const PUMP = { space: 'asset-space', externalId: 'PUMP-1' };
const VALVE = { space: 'asset-space', externalId: 'VALVE-1' };
const SCENE_ASSETS: SceneAssetKeys = {
  assetKeys: ['asset-space:PUMP-1'],
  labels: [],
  isPending: false,
};
const DIAGRAMS: AssetDiagram[] = [
  {
    key: 'file-space:PID-100',
    file: { space: 'file-space', externalId: 'PID-100' },
    name: 'PID-100',
    pages: [1, 2],
  },
];
const DRAWING: DiagramDrawing = {
  source: { type: 'url', url: 'https://example.test/pid.svg', mimeType: 'image/svg+xml' },
  boxes: [
    { key: 'pump', page: 1, x: 0.1, y: 0.1, width: 0.1, height: 0.1, asset: PUMP, text: 'P-101' },
    { key: 'valve', page: 1, x: 0.5, y: 0.5, width: 0.1, height: 0.1, asset: VALVE, text: 'V-201' },
  ],
};
const OVERLAY_INFO: Omit<OverlayRenderInfo, 'pageNumber'> = {
  width: 100,
  height: 100,
  originalWidth: 100,
  originalHeight: 100,
  rotation: 0,
};

describe(PidCanvas.name, () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = vi.fn<(options?: boolean | ScrollIntoViewOptions) => void>();
  });

  it('says the P&IDs are being looked up', () => {
    renderCanvas({
      diagramRepository: { findAssetDiagrams: () => new Promise<never>(() => undefined) },
    });

    expect(screen.getByText('Finding the P&IDs of this plant...')).toBeInTheDocument();
  });

  it('offers a retry when the lookup fails', async () => {
    renderCanvas({
      diagramRepository: { findAssetDiagrams: () => Promise.reject(new Error('Forbidden')) },
    });

    expect(await screen.findByText('The P&IDs could not be loaded')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Retry' })).toBeInTheDocument();
  });

  it('says when no P&ID shows a plant asset', async () => {
    renderCanvas();

    expect(await screen.findByText('No P&IDs found')).toBeInTheDocument();
  });

  it('lays out a tile for each P&ID page', async () => {
    renderCanvas(withDiagrams());

    const tiles = await screen.findAllByRole('article');

    expect(tiles).toHaveLength(2);
    expect(within(tiles[0]).getByText('PID-100')).toBeInTheDocument();
    expect(within(tiles[1]).getByText('Page 2')).toBeInTheDocument();
  });

  it('highlights the selected asset on the drawings', async () => {
    renderCanvas(withDiagrams(), PUMP);

    expect(
      await screen.findByRole('button', { name: 'P-101, Selected asset' }),
    ).toBeInTheDocument();
  });

  it('selects a clicked asset and finds it in 3D', async () => {
    const user = userEvent.setup();
    const store = makeNavigationStore();

    renderCanvas({ ...withDiagrams(), store });
    await user.click(await screen.findByRole('button', { name: 'V-201' }));

    expect(store.getState().navigationState.threeDAsset).toEqual(VALVE);
  });

  it('zooms the tiles in and out', async () => {
    const user = userEvent.setup();

    renderCanvas(withDiagrams());
    const [tile] = await screen.findAllByRole('article');

    await user.click(screen.getByRole('button', { name: 'Zoom in on P&IDs' }));
    expect(tile).toHaveStyle({ width: '475px' });

    await user.click(screen.getByRole('button', { name: 'Reset P&ID zoom' }));
    expect(tile).toHaveStyle({ width: '380px' });
  });
});

function withDiagrams(): ThreeDTestOptions {
  return {
    diagramRepository: {
      findAssetDiagrams: () => Promise.resolve(DIAGRAMS),
      loadDiagram: () => Promise.resolve(DRAWING),
    },
  };
}

function renderCanvas(options: ThreeDTestOptions = {}, selectedAsset?: AssetIdentifier) {
  const Wrapper = makeThreeDWrapper(options);
  const viewer = vi.fn<typeof CogniteFileViewer>((properties) => (
    <div>{properties.renderOverlay?.({ ...OVERLAY_INFO, pageNumber: properties.page ?? 1 })}</div>
  ));
  const visibility = {
    observeVisibility: (_element: Element, _margin: string, onVisible: () => void) => {
      onVisible();

      return () => undefined;
    },
  };

  function Providers({ children }: { children: ReactNode }) {
    return (
      <Wrapper>
        <DocumentViewerContext.Provider value={{ CogniteFileViewer: viewer }}>
          <UseIsOnScreenContext.Provider value={visibility}>
            {children}
          </UseIsOnScreenContext.Provider>
        </DocumentViewerContext.Provider>
      </Wrapper>
    );
  }

  return render(
    <PidCanvas sceneName="Ruwais" sceneAssets={SCENE_ASSETS} selectedAsset={selectedAsset} />,
    { wrapper: Providers },
  );
}

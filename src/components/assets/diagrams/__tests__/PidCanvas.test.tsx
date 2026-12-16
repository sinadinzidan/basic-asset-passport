import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeThreeDWrapper, type ThreeDTestOptions } from '../../../../__mocks__/ThreeDTestWrapper';
import type { CogniteFileViewer } from '../../../../cognite-file-viewer';
import type { OverlayRenderInfo } from '../../../../cognite-file-viewer/types';
import { UseIsOnScreenContext } from '../../../../hooks/general/useIsOnScreen';
import type { AssetIdentifier } from '../../../../types/asset';
import type { DiagramDrawing } from '../../../../types/assetDiagram';
import { DocumentViewerContext } from '../../documents/documentViewerContext';
import { PidCanvas } from '../PidCanvas';

const PUMP = { space: 'asset-space', externalId: 'PUMP-1' };
const VALVE = { space: 'asset-space', externalId: 'VALVE-1' };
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

  it('says how to add P&IDs while the canvas is empty', () => {
    renderCanvas();

    expect(screen.getByText('The P&ID canvas is empty')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Clear the P&ID canvas' })).not.toBeInTheDocument();
  });

  it('lays out a tile for each page of the added P&IDs', async () => {
    renderCanvas(withDiagrams());

    const tiles = await screen.findAllByRole('article');

    expect(tiles).toHaveLength(2);
    expect(within(tiles[0]).getByText('PID-100')).toBeInTheDocument();
    expect(within(tiles[1]).getByText('Page 2')).toBeInTheDocument();
  });

  it('removes a P&ID from the canvas', async () => {
    const user = userEvent.setup();
    const options = withDiagrams();

    renderCanvas(options);
    const [removeFirstPage] = await screen.findAllByRole('button', {
      name: 'Remove PID-100 from the canvas',
    });

    await user.click(removeFirstPage);

    expect(options.store?.getState().navigationState).not.toHaveProperty('twinCanvasDiagrams');
  });

  it('clears the canvas', async () => {
    const user = userEvent.setup();
    const options = withDiagrams();

    renderCanvas(options);
    await user.click(await screen.findByRole('button', { name: 'Clear the P&ID canvas' }));

    expect(await screen.findByText('The P&ID canvas is empty')).toBeInTheDocument();
  });

  it('highlights the selected asset on the drawings', async () => {
    renderCanvas(withDiagrams(), PUMP);

    expect(
      await screen.findByRole('button', { name: 'P-101, Selected asset' }),
    ).toBeInTheDocument();
  });

  it('selects a clicked asset and finds it in 3D', async () => {
    const user = userEvent.setup();
    const options = withDiagrams();

    renderCanvas(options);
    await user.click(await screen.findByRole('button', { name: 'V-201' }));

    expect(options.store?.getState().navigationState.threeDAsset).toEqual(VALVE);
  });

  it('zooms the board in and fits it again, showing the zoom level', async () => {
    const user = userEvent.setup();

    renderCanvas(withDiagrams());
    await screen.findAllByRole('article');

    expect(screen.getByRole('status', { name: 'Zoom level' })).toHaveTextContent('100%');

    await user.click(screen.getByRole('button', { name: 'Zoom in on P&IDs' }));
    expect(screen.getByRole('status', { name: 'Zoom level' })).toHaveTextContent('125%');

    await user.click(screen.getByRole('button', { name: 'Fit all P&IDs' }));
    expect(screen.getByRole('status', { name: 'Zoom level' })).toHaveTextContent('100%');
  });

  it('offers the board to the keyboard', async () => {
    renderCanvas(withDiagrams());

    expect(await screen.findByRole('application', { name: /^P&ID board/ })).toHaveAttribute(
      'tabindex',
      '0',
    );
  });
});

function withDiagrams(): ThreeDTestOptions {
  return {
    store: makeNavigationStore({
      twinCanvasDiagrams: [{ space: 'file-space', externalId: 'PID-100', pages: [1, 2] }],
    }),
    diagramRepository: { loadDiagram: () => Promise.resolve(DRAWING) },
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

  return render(<PidCanvas selectedAsset={selectedAsset} />, { wrapper: Providers });
}

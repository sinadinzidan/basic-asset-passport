import { TooltipProvider } from '@cognite/aura/components/tooltip';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentProps } from 'react';
import { beforeEach, describe, expect, it, vi, type Mock } from 'vitest';

import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeMockDiagramRepository } from '../../../../__mocks__/mockAssetDiagrams';
import type { CogniteFileViewer } from '../../../../cognite-file-viewer';
import type { CogniteFileViewerProps } from '../../../../cognite-file-viewer/types';
import { DiagramContext } from '../../../../hooks/assets/diagrams/useDiagramContext';
import { DocumentViewerContext } from '../../../../hooks/assets/documentViewerContext';
import type { AssetDiagram, DiagramDrawing } from '../../../../types/assetDiagram';
import { AssetDiagramDialog } from '../AssetDiagramDialog';

const PICKED = { space: 'assets', externalId: 'FLOC-1' };
const OVERVIEW: AssetDiagram = {
  key: 'files:PID-1',
  file: { space: 'files', externalId: 'PID-1' },
  name: 'P&ID 1',
  pages: [1],
};
const DETAIL: AssetDiagram = {
  key: 'files:PID-2',
  file: { space: 'files', externalId: 'PID-2' },
  name: 'P&ID 2',
  pages: [1],
};
const DRAWING: DiagramDrawing = {
  source: { type: 'url', url: 'https://example.test/pid.svg', mimeType: 'image/svg+xml' },
  boxes: [
    { key: 'b1', page: 1, x: 0.1, y: 0.1, width: 0.1, height: 0.1, asset: PICKED, text: 'P-101' },
  ],
};

type DialogState = ComponentProps<typeof AssetDiagramDialog>['diagram'];

describe(AssetDiagramDialog.name, () => {
  let viewer: Mock<typeof CogniteFileViewer>;

  beforeEach(() => {
    viewer = vi.fn<typeof CogniteFileViewer>((properties) => (
      <div>{properties.renderOverlay?.(OVERLAY_INFO)}</div>
    ));
    Element.prototype.scrollIntoView = vi.fn<(options?: boolean | ScrollIntoViewOptions) => void>();
  });

  it('shows the P&ID with the picked asset highlighted, without the viewer boxes', () => {
    renderDialog();

    const dialog = screen.getByRole('dialog', { name: 'P&ID 1' });

    expect(within(dialog).getByText('Cooling Water Pump 1')).toBeInTheDocument();
    expect(
      within(dialog).getByRole('button', { name: 'P-101, Selected asset' }),
    ).toBeInTheDocument();
    expect(viewerProperties().showAnnotations).toBe(false);
    expect(viewerProperties()).toMatchObject({
      source: DRAWING.source,
      page: 1,
      fitMode: 'width',
    });
  });

  it('reads the P&ID file with the client of the diagram context', () => {
    const fileClient = makeMockClient();

    renderDialog({}, fileClient);

    expect(viewerProperties().client).toBe(fileClient);
  });

  it('offers no P&ID picker when the asset is on one P&ID', () => {
    renderDialog();

    expect(screen.queryByRole('combobox', { name: 'P&ID' })).not.toBeInTheDocument();
  });

  it('switches to another P&ID the asset is on', async () => {
    const user = userEvent.setup();
    const changeDiagram = vi.fn();

    renderDialog({ diagrams: [OVERVIEW, DETAIL], changeDiagram });

    await user.click(screen.getByRole('combobox', { name: 'P&ID' }));
    await user.click(screen.getByRole('option', { name: 'P&ID 2' }));

    expect(changeDiagram).toHaveBeenCalledWith(DETAIL.key);
  });

  it('turns the page from the controls once the document says how many pages it has', async () => {
    const user = userEvent.setup();
    const changePage = vi.fn();

    renderDialog({ changePage });

    act(() => viewerProperties().onDocumentLoad?.({ numPages: 3 }));
    await user.click(screen.getByRole('button', { name: 'Next page' }));

    expect(changePage).toHaveBeenCalledWith(2);
  });

  it('says the P&ID is loading', () => {
    renderDialog({ drawing: undefined, isLoadingDrawing: true });

    expect(screen.getByText('Loading P&ID...')).toBeInTheDocument();
    expect(viewer).not.toHaveBeenCalled();
  });

  it('reports a P&ID that could not be loaded and retries it', async () => {
    const user = userEvent.setup();
    const retryDrawing = vi.fn();

    renderDialog({
      drawing: undefined,
      isLoadingDrawing: false,
      drawingError: new Error('Not found'),
      drawingReason: 'Not found',
      retryDrawing,
    });

    expect(screen.getByText('The P&ID could not be loaded')).toBeInTheDocument();
    expect(screen.getByText(/Not found/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Retry' }));

    expect(retryDrawing).toHaveBeenCalled();
  });

  it('closes from its close button', async () => {
    const user = userEvent.setup();
    const close = vi.fn();

    renderDialog({ close });

    await user.click(screen.getByRole('button', { name: 'Close P&ID' }));

    expect(close).toHaveBeenCalled();
  });

  function renderDialog(overrides: Partial<DialogState> = {}, fileClient = makeMockClient()) {
    const diagram: DialogState = {
      diagrams: [OVERVIEW],
      activeKey: OVERVIEW.key,
      title: OVERVIEW.name,
      page: 1,
      drawing: DRAWING,
      isLoadingDrawing: false,
      drawingError: null,
      drawingReason: null,
      isRetryingDrawing: false,
      isSelectedAsset: (asset) => asset.externalId === PICKED.externalId,
      retryDrawing: vi.fn(),
      changeDiagram: vi.fn(),
      changePage: vi.fn(),
      openAsset: vi.fn(),
      close: vi.fn(),
      ...overrides,
    };

    return render(
      <TooltipProvider>
        <DiagramContext.Provider value={{ repository: makeMockDiagramRepository(), fileClient }}>
          <DocumentViewerContext.Provider value={{ CogniteFileViewer: viewer }}>
            <AssetDiagramDialog assetName="Cooling Water Pump 1" diagram={diagram} />
          </DocumentViewerContext.Provider>
        </DiagramContext.Provider>
      </TooltipProvider>,
    );
  }

  function viewerProperties(): CogniteFileViewerProps {
    const properties = viewer.mock.lastCall?.[0];

    if (!properties) throw new Error('The viewer was not rendered.');

    return properties;
  }
});

const OVERLAY_INFO = {
  width: 800,
  height: 500,
  originalWidth: 1600,
  originalHeight: 1000,
  pageNumber: 1,
  rotation: 0,
} as const;

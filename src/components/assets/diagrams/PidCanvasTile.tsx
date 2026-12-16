import type { CogniteClient } from '@cognite/sdk';
import { IconX } from '@tabler/icons-react';
import { useContext, useRef } from 'react';

import type { OverlayRenderInfo } from '../../../cognite-file-viewer/types';
import {
  DIAGRAM_LOAD_ERROR_DESCRIPTION,
  DIAGRAM_LOAD_ERROR_TITLE,
  DIAGRAM_LOADING_MESSAGE,
  formatRemoveDiagramLabel,
  PID_CANVAS_PAGE_LABEL,
  PID_TILE_PRELOAD_MARGIN,
} from '../../../constants/diagrams';
import { PREVIEW_DEFAULT_ZOOM } from '../../../constants/documents';
import type { PidCanvasTile as PidCanvasTileModel } from '../../../hooks/assets/diagrams/view-models/usePidCanvasViewModel';
import { usePidTileViewModel } from '../../../hooks/assets/diagrams/view-models/usePidTileViewModel';
import { useIsOnScreen } from '../../../hooks/general/useIsOnScreen';
import { getErrorReason } from '../../../lib/errorReason';
import type { AssetIdentifier } from '../../../types/asset';
import type { DiagramBox } from '../../../types/assetDiagram';
import { IconActionButton, LoadingNotice, RetryAlert } from '../../general';
import { DocumentViewerContext } from '../documents/documentViewerContext';

import { DiagramBoxOverlay } from './DiagramBoxOverlay';

type PidCanvasTileProps = {
  tile: PidCanvasTileModel;
  width: number;
  fileClient?: CogniteClient;
  isSelectedAsset: (asset: AssetIdentifier) => boolean;
  onSelectAsset: (asset: AssetIdentifier) => void;
  onRemove: (file: AssetIdentifier) => void;
};

type PidTileDrawingProps = Omit<PidCanvasTileProps, 'width' | 'onRemove'>;

export function PidCanvasTile({ width, onRemove, ...drawingProps }: PidCanvasTileProps) {
  const tileReference = useRef<HTMLElement | null>(null);
  const isOnScreen = useIsOnScreen(tileReference, PID_TILE_PRELOAD_MARGIN);
  const { tile } = drawingProps;

  function handleRemove(): void {
    onRemove(tile.file);
  }

  return (
    <article
      ref={tileReference}
      aria-label={`${tile.name}, ${PID_CANVAS_PAGE_LABEL} ${tile.page}`}
      className="pid-tile flex shrink-0 flex-col"
      style={{ width: `${width}px` }}
    >
      <header className="flex items-center justify-between gap-2 px-3 py-2">
        <h3 className="truncate text-sm font-semibold">{tile.name}</h3>
        <span className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
          {PID_CANVAS_PAGE_LABEL} {tile.page}
          <IconActionButton
            label={formatRemoveDiagramLabel(tile.name)}
            icon={<IconX aria-hidden className="size-4" />}
            onClick={handleRemove}
          />
        </span>
      </header>
      <div className="pid-tile__body p-2">
        {isOnScreen ? <PidTileDrawing {...drawingProps} /> : null}
      </div>
    </article>
  );
}

function PidTileDrawing({ tile, fileClient, isSelectedAsset, onSelectAsset }: PidTileDrawingProps) {
  const { CogniteFileViewer } = useContext(DocumentViewerContext);
  const { drawing, isLoading, error, retry } = usePidTileViewModel(tile.file);

  function handleBoxClick(box: DiagramBox): void {
    onSelectAsset(box.asset);
  }

  function renderOverlay({ pageNumber }: OverlayRenderInfo) {
    return (
      <DiagramBoxOverlay
        boxes={drawing?.boxes ?? []}
        page={pageNumber}
        isSelectedAsset={isSelectedAsset}
        onBoxClick={handleBoxClick}
        shouldScrollToSelected={false}
      />
    );
  }

  if (error) {
    return (
      <RetryAlert
        title={DIAGRAM_LOAD_ERROR_TITLE}
        description={DIAGRAM_LOAD_ERROR_DESCRIPTION}
        reason={getErrorReason(error)}
        isRetrying={isLoading}
        onRetry={retry}
      />
    );
  }

  if (isLoading || !drawing) return <LoadingNotice message={DIAGRAM_LOADING_MESSAGE} />;

  return (
    <CogniteFileViewer
      className="w-full"
      client={fileClient}
      fitMode="width"
      page={tile.page}
      renderOverlay={renderOverlay}
      showAnnotations={false}
      source={drawing.source}
      zoom={PREVIEW_DEFAULT_ZOOM}
    />
  );
}

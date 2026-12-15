import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@cognite/aura/components/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@cognite/aura/components/select';
import type { CogniteClient } from '@cognite/sdk';
import { IconSchema, IconX } from '@tabler/icons-react';
import { useContext, useState } from 'react';

import type { OverlayRenderInfo } from '../../../cognite-file-viewer/types';
import {
  CLOSE_DIAGRAM_LABEL,
  DIAGRAM_ASSET_LEGEND,
  DIAGRAM_LOAD_ERROR_DESCRIPTION,
  DIAGRAM_LOAD_ERROR_TITLE,
  DIAGRAM_LOADING_MESSAGE,
  DIAGRAM_PICKER_LABEL,
} from '../../../constants/diagrams';
import {
  PREVIEW_DEFAULT_ZOOM,
  PREVIEW_MAX_ZOOM,
  PREVIEW_MIN_ZOOM,
} from '../../../constants/documents';
import { getErrorReason } from '../../../lib/errorReason';
import type { AssetIdentifier } from '../../../types/asset';
import type { AssetDiagram, DiagramBox, DiagramDrawing } from '../../../types/assetDiagram';
import { IconActionButton, LoadingNotice, RetryAlert } from '../../general';
import {
  AnnotatedAssetPopover,
  type AnnotatedAssetTarget,
} from '../documents/AnnotatedAssetPopover';
import { DocumentPreviewControls } from '../documents/DocumentPreviewControls';
import { DocumentViewerContext } from '../documents/documentViewerContext';

import { DiagramBoxOverlay } from './DiagramBoxOverlay';

const SINGLE_PAGE_COUNT = 1;

type AssetDiagramDialogProps = {
  assetName: string;
  diagrams: readonly AssetDiagram[];
  activeKey: string | undefined;
  title: string;
  page: number;
  drawing: DiagramDrawing | undefined;
  isLoadingDrawing: boolean;
  drawingError: Error | null;
  fileClient?: CogniteClient;
  isSelectedAsset: (asset: AssetIdentifier) => boolean;
  onRetry: () => void;
  onDiagramChange: (key: string) => void;
  onPageChange: (page: number) => void;
  onOpenAsset: (asset: AssetIdentifier) => void;
  onClose: () => void;
};

export function AssetDiagramDialog({
  assetName,
  diagrams,
  activeKey,
  title,
  page,
  drawing,
  isLoadingDrawing,
  drawingError,
  fileClient,
  isSelectedAsset,
  onRetry,
  onDiagramChange,
  onPageChange,
  onOpenAsset,
  onClose,
}: AssetDiagramDialogProps) {
  const { CogniteFileViewer } = useContext(DocumentViewerContext);
  const [zoom, setZoom] = useState(PREVIEW_DEFAULT_ZOOM);
  const [pageCount, setPageCount] = useState(SINGLE_PAGE_COUNT);
  const [linkedTarget, setLinkedTarget] = useState<AnnotatedAssetTarget | null>(null);

  function handleOpenChange(isNextOpen: boolean): void {
    if (!isNextOpen) onClose();
  }

  function handleDiagramChange(key: string | null): void {
    if (key === null) return;

    setLinkedTarget(null);
    setZoom(PREVIEW_DEFAULT_ZOOM);
    setPageCount(SINGLE_PAGE_COUNT);
    onDiagramChange(key);
  }

  function handlePageChange(nextPage: number): void {
    setLinkedTarget(null);
    onPageChange(nextPage);
  }

  function handleZoomChange(nextZoom: number): void {
    setLinkedTarget(null);
    setZoom(nextZoom);
  }

  function handleDocumentLoad({ numPages }: { numPages: number }): void {
    setPageCount(numPages);
  }

  function handleBoxClick(box: DiagramBox, anchor: Element): void {
    setLinkedTarget({ asset: box.asset, anchor });
  }

  function handlePopoverClose(): void {
    setLinkedTarget(null);
  }

  function renderOverlay({ pageNumber }: OverlayRenderInfo) {
    return (
      <DiagramBoxOverlay
        boxes={drawing?.boxes ?? []}
        page={pageNumber}
        isSelectedAsset={isSelectedAsset}
        onBoxClick={handleBoxClick}
      />
    );
  }

  return (
    <Dialog open onOpenChange={handleOpenChange}>
      <DialogContent
        showCloseButton={false}
        className="diagram-dialog fixed inset-0 left-0 top-0 flex h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col gap-0 overflow-hidden rounded-none p-0 sm:max-w-none"
      >
        <header className="data-card__header twin-callout__header flex shrink-0 flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span aria-hidden className="icon-chip size-9">
              <IconSchema className="size-5" />
            </span>
            <div className="flex min-w-0 flex-col">
              <DialogTitle className="font-display truncate text-base font-semibold tracking-wide">
                {title}
              </DialogTitle>
              <DialogDescription className="truncate text-sm text-muted-foreground">
                {assetName}
              </DialogDescription>
            </div>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            {diagrams.length > 1 ? (
              <div className="hud-field-box w-72 max-w-full">
                <Select value={activeKey} onValueChange={handleDiagramChange}>
                  <SelectTrigger aria-label={DIAGRAM_PICKER_LABEL}>
                    <SelectValue>{title}</SelectValue>
                  </SelectTrigger>
                  <SelectContent>
                    {diagrams.map((diagram) => (
                      <SelectItem key={diagram.key} value={diagram.key}>
                        {diagram.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            ) : null}
            <IconActionButton
              label={CLOSE_DIAGRAM_LABEL}
              icon={<IconX aria-hidden className="size-4" />}
              onClick={onClose}
            />
          </div>
        </header>
        <div className="diagram-dialog__body min-h-0 flex-1 overflow-hidden p-4">
          {drawingError ? (
            <RetryAlert
              title={DIAGRAM_LOAD_ERROR_TITLE}
              description={DIAGRAM_LOAD_ERROR_DESCRIPTION}
              reason={getErrorReason(drawingError)}
              isRetrying={isLoadingDrawing}
              onRetry={onRetry}
            />
          ) : null}
          {!drawingError && (isLoadingDrawing || !drawing) ? (
            <LoadingNotice message={DIAGRAM_LOADING_MESSAGE} />
          ) : null}
          {!drawingError && drawing ? (
            <CogniteFileViewer
              key={activeKey}
              className="diagram-dialog__viewer h-full w-full overflow-auto"
              client={fileClient}
              fitMode="width"
              maxZoom={PREVIEW_MAX_ZOOM}
              minZoom={PREVIEW_MIN_ZOOM}
              onDocumentLoad={handleDocumentLoad}
              onPageChange={handlePageChange}
              onZoomChange={handleZoomChange}
              page={page}
              renderOverlay={renderOverlay}
              showAnnotations={false}
              source={drawing.source}
              zoom={zoom}
            />
          ) : null}
        </div>
        <footer className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-default px-4 py-3">
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <span aria-hidden className="diagram-legend-swatch" />
            {DIAGRAM_ASSET_LEGEND}
          </p>
          <DocumentPreviewControls
            page={page}
            pageCount={pageCount}
            zoom={zoom}
            onPageChange={handlePageChange}
            onZoomChange={handleZoomChange}
          />
        </footer>
        <AnnotatedAssetPopover
          target={linkedTarget}
          onClose={handlePopoverClose}
          onOpenAsset={onOpenAsset}
        />
      </DialogContent>
    </Dialog>
  );
}

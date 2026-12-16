import { IconClearAll, IconFocus2, IconZoomIn, IconZoomOut } from '@tabler/icons-react';

import {
  PID_CANVAS_BOARD_LABEL,
  PID_CANVAS_CLEAR_LABEL,
  PID_CANVAS_DRAG_THRESHOLD_PX,
  PID_CANVAS_EMPTY_DESCRIPTION,
  PID_CANVAS_EMPTY_TITLE,
  PID_CANVAS_FIT_LABEL,
  PID_CANVAS_FIT_PADDING_PX,
  PID_CANVAS_GRID_PX,
  PID_CANVAS_KEY_PAN_PX,
  PID_CANVAS_LABEL,
  PID_CANVAS_MAX_ZOOM,
  PID_CANVAS_MIN_ZOOM,
  PID_CANVAS_TILE_GAP_PX,
  PID_CANVAS_TILE_WIDTH_PX,
  PID_CANVAS_ZOOM_IN_LABEL,
  PID_CANVAS_ZOOM_LEVEL_LABEL,
  PID_CANVAS_ZOOM_OUT_LABEL,
  PID_CANVAS_ZOOM_STEP,
} from '../../../constants/diagrams';
import { PERCENT_FACTOR } from '../../../constants/number';
import { usePidCanvasViewModel } from '../../../hooks/assets/diagrams/view-models/usePidCanvasViewModel';
import { useWhiteboardView } from '../../../hooks/general/useWhiteboardView';
import { boardWidth } from '../../../lib/canvasView';
import { cn } from '../../../lib/utils';
import type { AssetIdentifier } from '../../../types/asset';
import { EmptyStateMessage, IconActionButton } from '../../general';

import { PidCanvasTile } from './PidCanvasTile';

const ZOOM_LIMITS = { min: PID_CANVAS_MIN_ZOOM, max: PID_CANVAS_MAX_ZOOM };

type PidCanvasProps = {
  selectedAsset: AssetIdentifier | undefined;
};

export function PidCanvas({ selectedAsset }: PidCanvasProps) {
  const viewModel = usePidCanvasViewModel({ selectedAsset });
  const {
    view,
    isPanning,
    viewportRef,
    contentRef,
    canZoomIn,
    canZoomOut,
    zoomIn,
    zoomOut,
    fit,
    handlers,
  } = useWhiteboardView({
    limits: ZOOM_LIMITS,
    step: PID_CANVAS_ZOOM_STEP,
    fitPadding: PID_CANVAS_FIT_PADDING_PX,
    dragThreshold: PID_CANVAS_DRAG_THRESHOLD_PX,
    keyPanStep: PID_CANVAS_KEY_PAN_PX,
    fitKey: viewModel.tiles.map(({ key }) => key).join('|'),
  });
  const { x, y, scale } = view;

  return (
    <section
      aria-label={PID_CANVAS_LABEL}
      className="pid-canvas relative size-full min-h-[420px] overflow-hidden"
    >
      {viewModel.isEmpty ? (
        <div className="p-4">
          <EmptyStateMessage
            title={PID_CANVAS_EMPTY_TITLE}
            description={PID_CANVAS_EMPTY_DESCRIPTION}
          />
        </div>
      ) : (
        <div
          ref={viewportRef}
          role="application"
          aria-label={PID_CANVAS_BOARD_LABEL}
          tabIndex={0}
          className={cn(
            'pid-board absolute inset-0 touch-none select-none focus-visible:outline-2 focus-visible:-outline-offset-2',
            isPanning ? 'cursor-grabbing' : 'cursor-grab',
          )}
          style={{
            backgroundPosition: `${x}px ${y}px`,
            backgroundSize: `${PID_CANVAS_GRID_PX * scale}px ${PID_CANVAS_GRID_PX * scale}px`,
          }}
          {...handlers}
        >
          <div
            ref={contentRef}
            className="absolute top-0 left-0 flex origin-top-left flex-wrap content-start items-start"
            style={{
              width: `${boardWidth(viewModel.tiles.length, PID_CANVAS_TILE_WIDTH_PX, PID_CANVAS_TILE_GAP_PX)}px`,
              gap: `${PID_CANVAS_TILE_GAP_PX}px`,
              transform: `translate(${x}px, ${y}px) scale(${scale})`,
            }}
          >
            {viewModel.tiles.map((tile) => (
              <PidCanvasTile
                key={tile.key}
                tile={tile}
                width={PID_CANVAS_TILE_WIDTH_PX}
                fileClient={viewModel.fileClient}
                isSelectedAsset={viewModel.isSelectedAsset}
                onSelectAsset={viewModel.selectAsset}
                onRemove={viewModel.removeDiagram}
              />
            ))}
          </div>
        </div>
      )}
      {viewModel.isEmpty ? null : (
        <div className="pid-board__tools absolute top-3 right-3 z-10 flex items-center gap-1">
          <IconActionButton
            label={PID_CANVAS_ZOOM_OUT_LABEL}
            icon={<IconZoomOut aria-hidden className="size-4" />}
            isDisabled={!canZoomOut}
            onClick={zoomOut}
          />
          <output
            aria-label={PID_CANVAS_ZOOM_LEVEL_LABEL}
            className="min-w-12 text-center text-xs text-muted-foreground tabular-nums"
          >
            {Math.round(scale * PERCENT_FACTOR)}%
          </output>
          <IconActionButton
            label={PID_CANVAS_ZOOM_IN_LABEL}
            icon={<IconZoomIn aria-hidden className="size-4" />}
            isDisabled={!canZoomIn}
            onClick={zoomIn}
          />
          <IconActionButton
            label={PID_CANVAS_FIT_LABEL}
            icon={<IconFocus2 aria-hidden className="size-4" />}
            onClick={fit}
          />
          <IconActionButton
            label={PID_CANVAS_CLEAR_LABEL}
            icon={<IconClearAll aria-hidden className="size-4" />}
            onClick={viewModel.clear}
          />
        </div>
      )}
    </section>
  );
}

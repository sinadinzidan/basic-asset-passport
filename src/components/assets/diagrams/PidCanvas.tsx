import { IconClearAll, IconFocus2, IconZoomIn, IconZoomOut } from '@tabler/icons-react';

import {
  PID_CANVAS_CLEAR_LABEL,
  PID_CANVAS_DEFAULT_ZOOM,
  PID_CANVAS_EMPTY_DESCRIPTION,
  PID_CANVAS_EMPTY_TITLE,
  PID_CANVAS_LABEL,
  PID_CANVAS_MAX_ZOOM,
  PID_CANVAS_MIN_ZOOM,
  PID_CANVAS_TILE_WIDTH_PX,
  PID_CANVAS_ZOOM_IN_LABEL,
  PID_CANVAS_ZOOM_OUT_LABEL,
  PID_CANVAS_ZOOM_RESET_LABEL,
  PID_CANVAS_ZOOM_STEP,
} from '../../../constants/diagrams';
import { usePidCanvasViewModel } from '../../../hooks/assets/diagrams/view-models/usePidCanvasViewModel';
import { useCanvasZoom } from '../../../hooks/general/useCanvasZoom';
import type { AssetIdentifier } from '../../../types/asset';
import { EmptyStateMessage, IconActionButton } from '../../general';

import { PidCanvasTile } from './PidCanvasTile';

const ZOOM_LIMITS = {
  initial: PID_CANVAS_DEFAULT_ZOOM,
  min: PID_CANVAS_MIN_ZOOM,
  max: PID_CANVAS_MAX_ZOOM,
  step: PID_CANVAS_ZOOM_STEP,
};

type PidCanvasProps = {
  selectedAsset: AssetIdentifier | undefined;
};

export function PidCanvas({ selectedAsset }: PidCanvasProps) {
  const viewModel = usePidCanvasViewModel({ selectedAsset });
  const { zoom, canZoomIn, canZoomOut, zoomIn, zoomOut, resetZoom } = useCanvasZoom(ZOOM_LIMITS);
  const tileWidth = PID_CANVAS_TILE_WIDTH_PX * zoom;

  return (
    <section
      aria-label={PID_CANVAS_LABEL}
      className="pid-canvas relative size-full min-h-[420px] overflow-hidden"
    >
      <div className="absolute inset-0 overflow-auto p-4">
        {viewModel.isEmpty ? (
          <EmptyStateMessage
            title={PID_CANVAS_EMPTY_TITLE}
            description={PID_CANVAS_EMPTY_DESCRIPTION}
          />
        ) : null}
        <div className="flex flex-wrap content-start items-start gap-4">
          {viewModel.tiles.map((tile) => (
            <PidCanvasTile
              key={tile.key}
              tile={tile}
              width={tileWidth}
              fileClient={viewModel.fileClient}
              isSelectedAsset={viewModel.isSelectedAsset}
              onSelectAsset={viewModel.selectAsset}
              onRemove={viewModel.removeDiagram}
            />
          ))}
        </div>
      </div>
      {viewModel.isEmpty ? null : (
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1">
          <IconActionButton
            label={PID_CANVAS_ZOOM_OUT_LABEL}
            icon={<IconZoomOut aria-hidden className="size-4" />}
            isDisabled={!canZoomOut}
            onClick={zoomOut}
          />
          <IconActionButton
            label={PID_CANVAS_ZOOM_RESET_LABEL}
            icon={<IconFocus2 aria-hidden className="size-4" />}
            onClick={resetZoom}
          />
          <IconActionButton
            label={PID_CANVAS_ZOOM_IN_LABEL}
            icon={<IconZoomIn aria-hidden className="size-4" />}
            isDisabled={!canZoomIn}
            onClick={zoomIn}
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

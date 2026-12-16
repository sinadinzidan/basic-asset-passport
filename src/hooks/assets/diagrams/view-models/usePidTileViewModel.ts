import type { AssetIdentifier } from '../../../../types/asset';
import { useDiagramDrawing } from '../useDiagramDrawing';

export function usePidTileViewModel(file: AssetIdentifier) {
  const drawing = useDiagramDrawing(file);

  return {
    drawing: drawing.data,
    isLoading: drawing.isPending,
    error: drawing.isError ? drawing.error : null,
    retry: drawing.retry,
  };
}

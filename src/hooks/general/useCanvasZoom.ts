import { useState } from 'react';

type CanvasZoomLimits = {
  initial: number;
  min: number;
  max: number;
  step: number;
};

export function useCanvasZoom({ initial, min, max, step }: CanvasZoomLimits) {
  const [zoom, setZoom] = useState(initial);

  function zoomIn(): void {
    setZoom((current) => Math.min(max, current + step));
  }

  function zoomOut(): void {
    setZoom((current) => Math.max(min, current - step));
  }

  function resetZoom(): void {
    setZoom(initial);
  }

  return {
    zoom,
    canZoomIn: zoom < max,
    canZoomOut: zoom > min,
    zoomIn,
    zoomOut,
    resetZoom,
  };
}

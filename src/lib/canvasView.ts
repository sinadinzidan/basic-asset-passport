import { PID_CANVAS_WHEEL_ZOOM_SENSITIVITY } from '../constants/diagrams';

export type CanvasView = { x: number; y: number; scale: number };
export type CanvasPoint = { x: number; y: number };
export type CanvasSize = { width: number; height: number };
export type CanvasZoomLimits = { min: number; max: number };

export const DEFAULT_CANVAS_VIEW: CanvasView = { x: 0, y: 0, scale: 1 };

const FULL_SIZE_SCALE = 1;
const HALF = 2;

export function zoomAt(
  view: CanvasView,
  nextScale: number,
  point: CanvasPoint,
  limits: CanvasZoomLimits,
): CanvasView {
  const scale = clampScale(nextScale, limits);
  const ratio = scale / view.scale;

  return {
    x: point.x - (point.x - view.x) * ratio,
    y: point.y - (point.y - view.y) * ratio,
    scale,
  };
}

export function panBy(view: CanvasView, delta: CanvasPoint): CanvasView {
  return { ...view, x: view.x + delta.x, y: view.y + delta.y };
}

export function fitView(
  content: CanvasSize,
  viewport: CanvasSize,
  padding: number,
  limits: CanvasZoomLimits,
): CanvasView {
  if (content.width <= 0 || content.height <= 0) return DEFAULT_CANVAS_VIEW;

  const scale = clampScale(
    Math.min(
      (viewport.width - padding * HALF) / content.width,
      (viewport.height - padding * HALF) / content.height,
      FULL_SIZE_SCALE,
    ),
    limits,
  );

  return {
    x: (viewport.width - content.width * scale) / HALF,
    y: (viewport.height - content.height * scale) / HALF,
    scale,
  };
}

export function wheelZoomFactor(deltaY: number): number {
  return Math.exp(-deltaY * PID_CANVAS_WHEEL_ZOOM_SENSITIVITY);
}

function clampScale(scale: number, { min, max }: CanvasZoomLimits): number {
  return Math.min(max, Math.max(min, scale));
}

export function boardWidth(tileCount: number, tileWidth: number, gap: number): number {
  const columns = Math.max(1, Math.ceil(Math.sqrt(tileCount)));

  return columns * tileWidth + (columns - 1) * gap;
}

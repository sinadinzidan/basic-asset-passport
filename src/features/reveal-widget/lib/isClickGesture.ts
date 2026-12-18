import type { ScreenPoint } from '../../../types/twinViewer';

export function isClickGesture(start: ScreenPoint, end: ScreenPoint, tolerance: number): boolean {
  return Math.hypot(end.x - start.x, end.y - start.y) <= tolerance;
}

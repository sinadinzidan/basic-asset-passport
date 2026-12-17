import { HALF } from '../../constants/number';
import { CRITICALITY_PIN } from '../../constants/threeD';
import type {
  PinCandidate,
  PinRectangle,
  PlacedPin,
  ScreenPoint,
  ScreenSize,
} from '../../types/twinViewer';

export function isInsideViewport(point: ScreenPoint, viewport: ScreenSize): boolean {
  return point.x >= 0 && point.y >= 0 && point.x <= viewport.width && point.y <= viewport.height;
}

export function toPinRectangle(anchor: ScreenPoint, size: ScreenSize): PinRectangle {
  const halfWidth = size.width * HALF;

  return {
    left: anchor.x - halfWidth,
    top: anchor.y - size.height,
    right: anchor.x + halfWidth,
    bottom: anchor.y,
  };
}

export function doPinRectanglesOverlap(first: PinRectangle, second: PinRectangle): boolean {
  const spacing = CRITICALITY_PIN.SPACING_PX;

  return (
    first.left < second.right + spacing &&
    second.left < first.right + spacing &&
    first.top < second.bottom + spacing &&
    second.top < first.bottom + spacing
  );
}

export function placeCriticalityPins(
  candidates: PinCandidate[],
  viewport: ScreenSize,
  maxCount: number,
): PlacedPin[] {
  const nearestFirst = candidates
    .filter((candidate) => isInsideViewport(candidate.point, viewport))
    .sort((first, second) => first.distance - second.distance);

  const placed: PlacedPin[] = [];
  const taken: PinRectangle[] = [];

  for (const candidate of nearestFirst) {
    if (placed.length >= maxCount) break;

    const rectangle = toPinRectangle(candidate.point, candidate.size);

    if (taken.some((other) => doPinRectanglesOverlap(other, rectangle))) continue;

    taken.push(rectangle);
    placed.push({ key: candidate.key, point: candidate.point });
  }

  return placed;
}

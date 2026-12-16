import { Vector3, type Box3 } from 'three';

import { TWIN } from '../../constants/threeD';
import type { ScreenPoint } from '../../types/twinViewer';

const toCorners = ({ min, max }: Box3): Vector3[] =>
  [min.x, max.x].flatMap((cornerX) =>
    [min.y, max.y].flatMap((cornerY) =>
      [min.z, max.z].map((cornerZ) => new Vector3(cornerX, cornerY, cornerZ)),
    ),
  );

const spanOf = (values: number[]): number => Math.max(...values) - Math.min(...values);

export const isBoxFramed = (
  box: Box3,
  eye: Vector3,
  project: (point: Vector3) => ScreenPoint | undefined,
): boolean => {
  if (box.isEmpty() || box.containsPoint(eye)) {
    return true;
  }

  const corners = toCorners(box).flatMap((corner) => {
    const screen = project(corner);

    return screen ? [screen] : [];
  });

  if (corners.length === 0) {
    return false;
  }

  const span = Math.max(
    spanOf(corners.map((corner) => corner.x)),
    spanOf(corners.map((corner) => corner.y)),
  );

  return span >= TWIN.MIN_FRAMED_SCREEN_SHARE;
};

import type { Box3 } from 'three';
import { Vector3 } from 'three';

export const topCenter = (box: Box3): Vector3 => {
  const center = box.getCenter(new Vector3());

  return new Vector3(center.x, box.max.y, center.z);
};

import { Box3, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import type { ScreenPoint } from '../../../types/twinViewer';
import { isBoxFramed } from '../isBoxFramed';

const MODEL_BOX = new Box3(new Vector3(0, 0, 0), new Vector3(10, 10, 10));
const OUTSIDE_EYE = new Vector3(100, 100, 100);

describe(isBoxFramed.name, () => {
  it('treats an empty box as framed, as there is nothing to find', () => {
    expect(isBoxFramed(new Box3(), OUTSIDE_EYE, spreadAcross(1))).toBe(true);
  });

  it('treats a camera inside the box as framed', () => {
    expect(isBoxFramed(MODEL_BOX, new Vector3(5, 5, 5), offScreen)).toBe(true);
  });

  it('is not framed when no corner of the box is on screen', () => {
    expect(isBoxFramed(MODEL_BOX, OUTSIDE_EYE, offScreen)).toBe(false);
  });

  it('is not framed when the box shrinks to a dot on screen', () => {
    expect(isBoxFramed(MODEL_BOX, OUTSIDE_EYE, spreadAcross(0.01))).toBe(false);
  });

  it('is framed when the box fills a fair share of the screen', () => {
    expect(isBoxFramed(MODEL_BOX, OUTSIDE_EYE, spreadAcross(0.4))).toBe(true);
  });
});

const offScreen = (): ScreenPoint | undefined => undefined;

function spreadAcross(share: number): (point: Vector3) => ScreenPoint {
  return (point: Vector3) => ({ x: (point.x / 10) * share, y: (point.y / 10) * share });
}

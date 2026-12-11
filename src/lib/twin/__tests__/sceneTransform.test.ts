import { Matrix4, Vector3 } from 'three';
import { describe, expect, it } from 'vitest';

import { buildModelMatrix, toViewerCamera } from '../sceneTransform';

const Z_UP_TO_Y_UP = new Matrix4().set(1, 0, 0, 0, 0, 0, 1, 0, 0, -1, 0, 0, 0, 0, 0, 1);
const NO_TURN = { x: 0, y: 0, z: 0 };

describe(buildModelMatrix.name, () => {
  it('scales, then turns, then moves the model, in CDF coordinates, then into the viewer', () => {
    const matrix = buildModelMatrix(
      {
        translation: { x: 10, y: 20, z: 30 },
        rotation: { x: 0, y: 0, z: 90 },
        scale: { x: 2, y: 2, z: 2 },
      },
      Z_UP_TO_Y_UP,
    );

    const point = new Vector3(1, 0, 0).applyMatrix4(matrix);

    expect(point.x).toBeCloseTo(10);
    expect(point.y).toBeCloseTo(30);
    expect(point.z).toBeCloseTo(-22);
  });

  it('leaves an unplaced model where CDF has it', () => {
    const matrix = buildModelMatrix(
      { translation: NO_TURN, rotation: NO_TURN, scale: { x: 1, y: 1, z: 1 } },
      new Matrix4(),
    );

    expect(matrix.equals(new Matrix4())).toBe(true);
  });
});

describe(toViewerCamera.name, () => {
  it('moves the saved camera and its target into the viewer', () => {
    const camera = toViewerCamera(
      { position: { x: 1, y: 2, z: 3 }, rotation: NO_TURN, target: { x: 4, y: 5, z: 6 } },
      Z_UP_TO_Y_UP,
    );

    expect(camera.position.toArray()).toEqual([1, 3, -2]);
    expect(camera.target.toArray()).toEqual([4, 6, -5]);
  });

  it('looks ahead of a camera saved without a target', () => {
    const camera = toViewerCamera(
      { position: { x: 0, y: 0, z: 0 }, rotation: NO_TURN },
      new Matrix4(),
    );

    expect(camera.target.toArray()).toEqual([0, 0, -50]);
  });
});

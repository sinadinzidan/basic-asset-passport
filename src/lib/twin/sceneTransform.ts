import { Euler, MathUtils, Matrix4, Quaternion, Vector3 } from 'three';

import { SCENE } from '../../constants/threeD';
import type { TwinSceneCamera, TwinTransform, TwinVector } from '../../types/scene';

const toVector = ({ x, y, z }: TwinVector): Vector3 => new Vector3(x, y, z);

const toEuler = ({ x, y, z }: TwinVector): Euler =>
  new Euler(MathUtils.degToRad(x), MathUtils.degToRad(y), MathUtils.degToRad(z));

export const buildModelMatrix = (
  { translation, rotation, scale }: TwinTransform,
  cdfToViewer: Matrix4,
): Matrix4 =>
  new Matrix4()
    .makeRotationFromEuler(toEuler(rotation))
    .multiply(new Matrix4().makeScale(scale.x, scale.y, scale.z))
    .premultiply(new Matrix4().makeTranslation(translation.x, translation.y, translation.z))
    .premultiply(cdfToViewer);

export const toViewerCamera = (
  { position, rotation, target }: TwinSceneCamera,
  cdfToViewer: Matrix4,
): { position: Vector3; target: Vector3 } => {
  const cameraPosition = toVector(position);

  const lookAt = target
    ? toVector(target)
    : cameraPosition
        .clone()
        .add(
          new Vector3(0, 0, -SCENE.CAMERA_LOOK_DISTANCE).applyQuaternion(
            new Quaternion().setFromEuler(toEuler(rotation)),
          ),
        );

  return {
    position: cameraPosition.applyMatrix4(cdfToViewer),
    target: lookAt.applyMatrix4(cdfToViewer),
  };
};

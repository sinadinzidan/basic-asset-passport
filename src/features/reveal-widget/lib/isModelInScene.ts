import type { TwinScene } from '../../../types/scene';

export function isModelInScene(
  scene: TwinScene | undefined,
  revisionId: number,
): scene is TwinScene {
  return scene !== undefined && scene.models.some((model) => model.revisionId === revisionId);
}

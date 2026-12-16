import type { TwinSceneAsset } from '../../types/scene';

import { toPassportAssetReference } from './toPassportAssetReference';

export function readSceneAssetLabels(assets: TwinSceneAsset[]): string[] {
  const labels = assets.flatMap((asset) => {
    const { name, externalId, tags } = toPassportAssetReference(asset);

    return [name, externalId, ...tags].map((label) => label.trim()).filter((label) => label !== '');
  });

  return [...new Set(labels)];
}

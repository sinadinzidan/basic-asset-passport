import type { TwinSceneAsset } from '../../types/scene';
import { compactTag } from '../compactTag';
import { getInstanceKey } from '../instanceKey';

import { pickLargestSceneAsset } from './pickLargestSceneAsset';
import { readSceneAssetTags } from './readSceneAssetTags';

type AssetReference = { space: string; externalId: string; name?: string | null };

function readSceneAssetNames(asset: TwinSceneAsset): string[] {
  return [asset.name, ...readSceneAssetTags(asset)].map(compactTag).filter((name) => name !== '');
}

export function resolveSceneAsset(
  assets: TwinSceneAsset[],
  reference: AssetReference,
): TwinSceneAsset | undefined {
  const key = getInstanceKey(reference);
  const sameInstance = pickLargestSceneAsset(assets.filter((asset) => asset.assetKey === key));

  if (sameInstance) return sameInstance;

  const wanted = [reference.name ?? '', reference.externalId]
    .map(compactTag)
    .filter((name) => name !== '');

  return pickLargestSceneAsset(
    assets.filter((asset) => readSceneAssetNames(asset).some((name) => wanted.includes(name))),
  );
}

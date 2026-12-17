import type { TwinSceneAsset } from '../../types/scene';
import { compactTag } from '../compactTag';
import { getInstanceKey } from '../instanceKey';

import { readSceneAssetTags } from './readSceneAssetTags';

type AssetReference = { space: string; externalId: string; name?: string | null };

function readSceneAssetNames(asset: TwinSceneAsset): string[] {
  return [asset.name, ...readSceneAssetTags(asset)].map(compactTag).filter((name) => name !== '');
}

function pickLargest(assets: TwinSceneAsset[]): TwinSceneAsset | undefined {
  return assets.reduce<TwinSceneAsset | undefined>(
    (largest, asset) => (!largest || asset.subtreeSize > largest.subtreeSize ? asset : largest),
    undefined,
  );
}

export function resolveSceneAsset(
  assets: TwinSceneAsset[],
  reference: AssetReference,
): TwinSceneAsset | undefined {
  const key = getInstanceKey(reference);
  const sameInstance = pickLargest(assets.filter((asset) => asset.assetKey === key));

  if (sameInstance) return sameInstance;

  const wanted = [reference.name ?? '', reference.externalId]
    .map(compactTag)
    .filter((name) => name !== '');

  return pickLargest(
    assets.filter((asset) => readSceneAssetNames(asset).some((name) => wanted.includes(name))),
  );
}

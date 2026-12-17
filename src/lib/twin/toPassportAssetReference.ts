import type { PassportAssetReference } from '../../types/passportAsset';
import type { TwinSceneAsset } from '../../types/scene';
import { parseInstanceKey } from '../instanceKey';

import { readSceneAssetTags } from './readSceneAssetTags';

export function toPassportAssetReference(asset: TwinSceneAsset): PassportAssetReference {
  const { space, externalId } = parseInstanceKey(asset.assetKey) ?? {
    space: '',
    externalId: asset.assetKey,
  };

  return { space, externalId, name: asset.name, tags: readSceneAssetTags(asset) };
}

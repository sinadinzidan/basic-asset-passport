import type { AssetIdentifier } from '../../types/asset';
import type { TwinSceneAsset } from '../../types/scene';
import { getInstanceKey } from '../instanceKey';

import { toPassportAssetReference } from './toPassportAssetReference';

export function toDiagramLookupAssets(
  sceneAsset: TwinSceneAsset,
  passportAsset: AssetIdentifier | undefined,
): AssetIdentifier[] {
  const { space, externalId } = toPassportAssetReference(sceneAsset);
  const sceneIdentifier = { space, externalId };

  return passportAsset && getInstanceKey(passportAsset) !== getInstanceKey(sceneIdentifier)
    ? [sceneIdentifier, { space: passportAsset.space, externalId: passportAsset.externalId }]
    : [sceneIdentifier];
}

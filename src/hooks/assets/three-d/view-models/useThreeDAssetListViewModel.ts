import type { AssetIdentifier } from '../../../../types/asset';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetTableViewModel } from '../../view-models/useAssetTableViewModel';

export function useThreeDAssetListViewModel() {
  const { openAsset: _openAsset, ...register } = useAssetTableViewModel();
  const { findAssetInThreeD } = useNavigationState((store) => store.actions);

  function findAsset({ space, externalId }: AssetIdentifier): void {
    findAssetInThreeD({ space, externalId });
  }

  return { ...register, findAsset };
}

import { ASSET_LIST_PAGE_SIZE } from '../../../../constants/threeD';
import type { AssetIdentifier } from '../../../../types/asset';
import type { ThreeDAssetChildRowsState } from '../../../../types/threeDAssetTree';
import { useChildAssets } from '../../useChildAssets';

export function useThreeDAssetChildrenViewModel({
  space,
  externalId,
}: AssetIdentifier): ThreeDAssetChildRowsState {
  const children = useChildAssets({ space, externalId }, ASSET_LIST_PAGE_SIZE);

  return {
    children: children.items,
    isChildListEmpty: !children.isPending && !children.error && children.items.length === 0,
    canSeeMore: children.canSeeMore,
    isLoadingMore: children.isLoadingMore,
    error: children.error,
    isFetching: children.isFetching,
    isPending: children.isPending,
    seeMore: children.seeMore,
    retry: children.retry,
  };
}

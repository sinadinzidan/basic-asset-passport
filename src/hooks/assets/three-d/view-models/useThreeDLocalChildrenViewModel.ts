import { ASSET_LIST_PAGE_SIZE } from '../../../../constants/threeD';
import type { AssetListItem } from '../../../../types/asset';
import type { ThreeDAssetChildRowsState } from '../../../../types/threeDAssetTree';
import { useListLimit } from '../../../general/useListLimit';

const NO_ERROR: Error | undefined = undefined;

function noRetry(): void {}

export function useThreeDLocalChildrenViewModel(
  children: AssetListItem[],
): ThreeDAssetChildRowsState {
  const { limit, showMore } = useListLimit(ASSET_LIST_PAGE_SIZE);

  return {
    children: children.slice(0, limit),
    isChildListEmpty: children.length === 0,
    canSeeMore: children.length > limit,
    isLoadingMore: false,
    error: NO_ERROR,
    isFetching: false,
    isPending: false,
    seeMore: showMore,
    retry: noRetry,
  };
}

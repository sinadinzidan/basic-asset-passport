import { ASSET_LIST_PAGE_SIZE } from '../../../../constants/threeD';
import type { AssetIdentifier } from '../../../../types/asset';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetList } from '../../useAssetList';

export function useThreeDAssetListViewModel() {
  const search = useNavigationState((store) => store.navigationState.twinAssetSearch ?? '');
  const { changeTwinAssetSearch, findAssetInThreeD } = useNavigationState((store) => store.actions);
  const list = useAssetList(search, ASSET_LIST_PAGE_SIZE);

  function findAsset({ space, externalId }: AssetIdentifier): void {
    findAssetInThreeD({ space, externalId });
  }

  return {
    search,
    changeSearch: changeTwinAssetSearch,
    assets: list.items,
    hasMore: list.hasMore,
    canShowMore: list.canShowMore,
    isLoadingMore: list.isLoadingMore,
    error: list.error,
    isError: list.isError,
    isFetching: list.isFetching,
    isPending: list.isPending,
    retry: list.retry,
    showMore: list.showMore,
    findAsset,
  };
}

import { ASSET_LIST_PAGE_SIZE } from '../../../../constants/threeD';
import type { AssetIdentifier } from '../../../../types/asset';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetFeed } from '../../useAssetFeed';

export function useThreeDAssetListViewModel() {
  const searchQuery = useNavigationState((store) => store.navigationState.searchQuery ?? '');
  const { changeSearchQuery, findAssetInThreeD } = useNavigationState((store) => store.actions);
  const feed = useAssetFeed(searchQuery, ASSET_LIST_PAGE_SIZE);

  function findAsset({ space, externalId }: AssetIdentifier): void {
    findAssetInThreeD({ space, externalId });
  }

  return {
    assets: feed.items,
    searchQuery,
    isSearching: searchQuery !== '',
    isSearchTruncated: feed.isSearchTruncated,
    canSeeMore: feed.canSeeMore,
    isLoadingMore: feed.isLoadingMore,
    error: feed.error,
    isError: feed.isError,
    isFetching: feed.isFetching,
    isPending: feed.isPending,
    changeSearchQuery,
    seeMore: feed.seeMore,
    retry: feed.retry,
    findAsset,
  };
}

import { ALL_PLANTS_LABEL, ASSET_LIST_PAGE_SIZE } from '../../../../constants/threeD';
import { getInstanceKey } from '../../../../lib/instanceKey';
import { findScenePlant } from '../../../../lib/plants';
import type { AssetIdentifier } from '../../../../types/asset';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetFeed } from '../../useAssetFeed';
import { usePlantNames } from '../../usePlantNames';

const NO_PLANTS: string[] = [];
const NO_EXPANDED_ASSETS: string[] = [];

export function useThreeDAssetListViewModel(sceneName?: string) {
  const searchQuery = useNavigationState((store) => store.navigationState.searchQuery ?? '');
  const expandedAssets = useNavigationState(
    (store) => store.navigationState.twinExpandedAssets ?? NO_EXPANDED_ASSETS,
  );
  const { changeSearchQuery, toggleTwinAsset, findAssetInThreeD } = useNavigationState(
    (store) => store.actions,
  );
  const plants = usePlantNames();

  const plantName = findScenePlant(sceneName, plants.data ?? NO_PLANTS);
  const isSearching = searchQuery.length > 0;

  const feed = useAssetFeed({
    searchText: searchQuery,
    pageSize: ASSET_LIST_PAGE_SIZE,
    plantName,
    isReady: !plants.isPending,
  });

  function findAsset({ space, externalId }: AssetIdentifier): void {
    findAssetInThreeD({ space, externalId });
  }

  function isExpanded(asset: AssetIdentifier): boolean {
    return expandedAssets.includes(getInstanceKey(asset));
  }

  function toggleAsset(asset: AssetIdentifier): void {
    toggleTwinAsset(getInstanceKey(asset));
  }

  return {
    assets: feed.items,
    searchQuery,
    isSearching,
    isTree: !isSearching,
    isSearchTruncated: feed.isSearchTruncated,
    canSeeMore: feed.canSeeMore,
    isLoadingMore: feed.isLoadingMore,
    error: feed.error,
    isError: feed.isError,
    isFetching: feed.isFetching,
    isPending: feed.isPending,
    plantLabel: plantName ?? ALL_PLANTS_LABEL,
    changeSearchQuery,
    seeMore: feed.seeMore,
    retry: feed.retry,
    findAsset,
    isExpanded,
    toggleAsset,
  };
}

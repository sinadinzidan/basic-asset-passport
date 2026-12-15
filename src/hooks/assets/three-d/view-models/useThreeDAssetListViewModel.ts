import { ALL_PLANTS_VALUE, ASSET_LIST_PAGE_SIZE } from '../../../../constants/threeD';
import { findScenePlant } from '../../../../lib/plants';
import type { AssetIdentifier } from '../../../../types/asset';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetFeed } from '../../useAssetFeed';
import { usePlantNames } from '../../usePlantNames';

const NO_PLANTS: string[] = [];

export function useThreeDAssetListViewModel(sceneName?: string) {
  const searchQuery = useNavigationState((store) => store.navigationState.searchQuery ?? '');
  const twinPlant = useNavigationState((store) => store.navigationState.twinPlant);
  const { changeSearchQuery, changeTwinPlant, findAssetInThreeD } = useNavigationState(
    (store) => store.actions,
  );
  const plants = usePlantNames();

  const plantNames = plants.data ?? NO_PLANTS;
  const isAllPlants = twinPlant === ALL_PLANTS_VALUE;
  const plantName = isAllPlants ? undefined : (twinPlant ?? findScenePlant(sceneName, plantNames));

  const feed = useAssetFeed({
    searchText: searchQuery,
    pageSize: ASSET_LIST_PAGE_SIZE,
    plantName,
    isReady: twinPlant !== undefined || !plants.isPending,
  });

  function findAsset({ space, externalId }: AssetIdentifier): void {
    findAssetInThreeD({ space, externalId });
  }

  return {
    assets: feed.items,
    searchQuery,
    isSearching: searchQuery.length > 0,
    isSearchTruncated: feed.isSearchTruncated,
    canSeeMore: feed.canSeeMore,
    isLoadingMore: feed.isLoadingMore,
    error: feed.error,
    isError: feed.isError,
    isFetching: feed.isFetching,
    isPending: feed.isPending,
    plants: plantNames,
    selectedPlant: plantName ?? ALL_PLANTS_VALUE,
    isLoadingPlants: plants.isPending,
    plantsError: plants.error,
    changeSearchQuery,
    choosePlant: changeTwinPlant,
    seeMore: feed.seeMore,
    retry: feed.retry,
    findAsset,
  };
}

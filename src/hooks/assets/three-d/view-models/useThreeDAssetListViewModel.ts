import { useMemo } from 'react';

import { ASSET_LIST_PAGE_SIZE } from '../../../../constants/threeD';
import { buildAssetForest, searchAssetBranches } from '../../../../lib/assetForest';
import { getInstanceKey } from '../../../../lib/instanceKey';
import { findScenePlant } from '../../../../lib/plants';
import type { AssetIdentifier, AssetListItem } from '../../../../types/asset';
import { useListLimit } from '../../../general/useListLimit';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetFeed } from '../../useAssetFeed';
import { usePlantNames } from '../../usePlantNames';
import { useSceneAssetBranches } from '../useSceneAssetBranches';

export type SceneAssetKeys = {
  sceneKey?: string;
  assetKeys: string[];
  labels: string[];
  isPending: boolean;
};

const NO_PLANTS: string[] = [];
const NO_EXPANDED_ASSETS: string[] = [];
const NO_SCENE_ASSETS: SceneAssetKeys = { assetKeys: [], labels: [], isPending: false };

export function useThreeDAssetListViewModel(
  sceneName?: string,
  sceneAssets: SceneAssetKeys = NO_SCENE_ASSETS,
) {
  const searchQuery = useNavigationState((store) => store.navigationState.searchQuery ?? '');
  const expandedAssets = useNavigationState(
    (store) => store.navigationState.twinExpandedAssets ?? NO_EXPANDED_ASSETS,
  );
  const isThreeDOnly = useNavigationState((store) =>
    Boolean(store.navigationState.isTwinThreeDOnly),
  );
  const { changeSearchQuery, toggleTwinAsset, findAssetInThreeD, changeTwinThreeDOnly } =
    useNavigationState((store) => store.actions);
  const plants = usePlantNames();
  const { limit, showMore } = useListLimit(ASSET_LIST_PAGE_SIZE);

  const plantName = findScenePlant(sceneName, plants.data ?? NO_PLANTS);
  const isSearching = searchQuery.length > 0;

  const feed = useAssetFeed({
    searchText: searchQuery,
    pageSize: ASSET_LIST_PAGE_SIZE,
    plantName,
    isReady: !plants.isPending && !isThreeDOnly,
  });

  const branches = useSceneAssetBranches({
    sceneKey: sceneAssets.sceneKey,
    assetKeys: sceneAssets.assetKeys,
    labels: sceneAssets.labels,
    plantName,
    isEnabled: isThreeDOnly && !sceneAssets.isPending && !plants.isPending,
  });

  const forest = useMemo(() => buildAssetForest(branches.data ?? []), [branches.data]);
  const threeDAssets: AssetListItem[] = isSearching
    ? searchAssetBranches(branches.data ?? [], searchQuery)
    : forest.roots;

  function findAsset({ space, externalId }: AssetIdentifier): void {
    findAssetInThreeD({ space, externalId });
  }

  function isExpanded(asset: AssetIdentifier): boolean {
    return expandedAssets.includes(getInstanceKey(asset));
  }

  function toggleAsset(asset: AssetIdentifier): void {
    toggleTwinAsset(getInstanceKey(asset));
  }

  const shared = {
    searchQuery,
    isSearching,
    isTree: !isSearching,
    isPlantShown: plantName === undefined,
    isThreeDOnly,
    changeThreeDOnly: changeTwinThreeDOnly,
    changeSearchQuery,
    findAsset,
    isExpanded,
    toggleAsset,
  };

  if (isThreeDOnly) {
    return {
      ...shared,
      assets: threeDAssets.slice(0, limit),
      childrenOf: forest.childrenOf,
      isSearchTruncated: false,
      canSeeMore: threeDAssets.length > limit,
      isLoadingMore: false,
      error: branches.error,
      isError: branches.error !== undefined,
      isFetching: branches.isFetching,
      isPending: sceneAssets.isPending || plants.isPending || branches.isPending,
      seeMore: showMore,
      retry: branches.retry,
    };
  }

  return {
    ...shared,
    assets: feed.items,
    childrenOf: undefined,
    isSearchTruncated: feed.isSearchTruncated,
    canSeeMore: feed.canSeeMore,
    isLoadingMore: feed.isLoadingMore,
    error: feed.error,
    isError: feed.isError,
    isFetching: feed.isFetching,
    isPending: feed.isPending,
    seeMore: feed.seeMore,
    retry: feed.retry,
  };
}

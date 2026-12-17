import { useMemo } from 'react';

import {
  ASSET_LIST_EMPTY_MESSAGE,
  ASSET_LIST_PAGE_SIZE,
  THREE_D_ONLY_EMPTY_MESSAGE,
} from '../../../../constants/threeD';
import { buildAssetForest, searchAssetBranches } from '../../../../lib/assetForest';
import { getInstanceKey } from '../../../../lib/instanceKey';
import { formatNoAssetMatchMessage } from '../../../../lib/twin/twinMessage';
import type { AssetIdentifier, AssetListItem } from '../../../../types/asset';
import type { SceneAssetKeys } from '../../../../types/scene';
import { useListLimit } from '../../../general/useListLimit';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetFeed } from '../../useAssetFeed';
import { useSceneAssetBranches } from '../useSceneAssetBranches';
import { useScenePlant } from '../useScenePlant';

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
  const { plantName, isPending: isPlantPending } = useScenePlant(sceneName);
  const { limit, showMore } = useListLimit(ASSET_LIST_PAGE_SIZE);
  const feed = useAssetFeed({
    searchText: searchQuery,
    pageSize: ASSET_LIST_PAGE_SIZE,
    plantName,
    isReady: !isPlantPending && !isThreeDOnly,
  });
  const branches = useSceneAssetBranches({
    sceneKey: sceneAssets.sceneKey,
    assetKeys: sceneAssets.assetKeys,
    labels: sceneAssets.labels,
    plantName,
    isEnabled: isThreeDOnly && !sceneAssets.isPending && !isPlantPending,
  });

  const isSearching = searchQuery.length > 0;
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

  const commonState = {
    searchQuery,
    isSearching,
    isTree: !isSearching,
    isPlantShown: plantName === undefined,
    isThreeDOnly,
    emptyMessage: readEmptyMessage({ isSearching, isThreeDOnly, searchQuery }),
    changeThreeDOnly: changeTwinThreeDOnly,
    changeSearchQuery,
    findAsset,
    isExpanded,
    toggleAsset,
  };

  if (isThreeDOnly) {
    const isPending = sceneAssets.isPending || isPlantPending || branches.isPending;

    return {
      ...commonState,
      assets: threeDAssets.slice(0, limit),
      isAssetListEmpty: !isPending && !branches.error && threeDAssets.length === 0,
      childrenOf: forest.childrenOf,
      isSearchTruncated: false,
      canSeeMore: threeDAssets.length > limit,
      isLoadingMore: false,
      error: branches.error,
      isError: branches.isError,
      isFetching: branches.isFetching,
      isPending,
      seeMore: showMore,
      retry: branches.retry,
    };
  }

  return {
    ...commonState,
    assets: feed.items,
    isAssetListEmpty: !feed.isPending && !feed.error && feed.items.length === 0,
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

type EmptyMessageOptions = { isSearching: boolean; isThreeDOnly: boolean; searchQuery: string };

function readEmptyMessage({ isSearching, isThreeDOnly, searchQuery }: EmptyMessageOptions): string {
  if (isSearching) return formatNoAssetMatchMessage(searchQuery);

  return isThreeDOnly ? THREE_D_ONLY_EMPTY_MESSAGE : ASSET_LIST_EMPTY_MESSAGE;
}

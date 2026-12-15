import { useState } from 'react';

import { ASSET_LIST_PAGE_SIZE } from '../../../../constants/threeD';
import type { AssetIdentifier, AssetListItem } from '../../../../types/asset';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetList } from '../../useAssetList';

const NO_ASSETS: AssetListItem[] = [];

export function useThreeDAssetListViewModel() {
  const search = useNavigationState((store) => store.navigationState.twinAssetSearch ?? '');
  const { changeTwinAssetSearch, findAssetInThreeD } = useNavigationState((store) => store.actions);
  const [extended, setExtended] = useState({ search, limit: ASSET_LIST_PAGE_SIZE });

  const limit = extended.search === search ? extended.limit : ASSET_LIST_PAGE_SIZE;
  const { data, error, isError, isFetching, isPending, isLoadingMore, retry } = useAssetList(
    search,
    limit,
  );

  function showMore(): void {
    setExtended({ search, limit: limit + ASSET_LIST_PAGE_SIZE });
  }

  function findAsset({ space, externalId }: AssetIdentifier): void {
    findAssetInThreeD({ space, externalId });
  }

  return {
    search,
    changeSearch: changeTwinAssetSearch,
    assets: data?.items ?? NO_ASSETS,
    hasMore: data?.hasMore ?? false,
    isLoadingMore,
    error,
    isError,
    isFetching,
    isPending,
    retry,
    showMore,
    findAsset,
  };
}

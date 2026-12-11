import type { AssetIdentifier, AssetListItem } from '../../../types/asset';
import { useNavigationState } from '../../general/useNavigationState';
import { useAssets } from '../useAssets';
import { useAssetSites } from '../useAssetSites';

const NO_ASSETS: AssetListItem[] = [];

export function useAssetTableViewModel() {
  const searchQuery = useNavigationState((store) => store.navigationState.searchQuery ?? '');
  const site = useNavigationState((store) => store.navigationState.site ?? '');
  const assetTableCursors = useNavigationState((store) => store.navigationState.assetTableCursors);
  const {
    changeSearchQuery,
    changeSite,
    goToNextAssetTablePage,
    goToPreviousAssetTablePage,
    goToFirstAssetTablePage,
    selectAsset,
  } = useNavigationState((store) => store.actions);
  const {
    data: assetPage,
    error,
    isError,
    isFetching,
    isPending,
    retry,
  } = useAssets(assetTableCursors?.[assetTableCursors.length - 1], searchQuery, site);
  const sites = useAssetSites();

  const pageCursors = assetTableCursors ?? [];
  const isSearching = searchQuery !== '';
  const nextCursor = assetPage?.nextCursor ?? null;

  function goToNextPage(): void {
    if (nextCursor) goToNextAssetTablePage(nextCursor);
  }

  function openAsset({ space, externalId }: AssetIdentifier): void {
    selectAsset({ space, externalId });
  }

  return {
    assets: assetPage?.items ?? NO_ASSETS,
    searchQuery,
    site,
    sites,
    isSearching,
    isSearchTruncated: isSearching && assetPage?.hasMore === true,
    pageNumber: pageCursors.length + 1,
    isOnLaterPage: pageCursors.length > 0,
    hasNextPage: nextCursor !== null,
    error,
    isError,
    isFetching,
    isPending,
    retry,
    changeSearchQuery,
    changeSite,
    goToNextPage,
    goToPreviousPage: goToPreviousAssetTablePage,
    goToFirstPage: goToFirstAssetTablePage,
    openAsset,
  };
}

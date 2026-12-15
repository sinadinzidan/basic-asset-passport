import { useInfiniteQuery } from '@tanstack/react-query';
import { useContext } from 'react';

import { MODEL } from '../../config/model';
import { ASSET_QUERY_STALE_TIME_MS } from '../../constants/assets';
import type { AssetListItem, AssetPage } from '../../types/asset';

import { useAssetClient } from './useAssetClient';
import { UseAssetsContext } from './useAssets';

const NO_ASSETS: AssetListItem[] = [];

export function useAssetFeed(searchText: string, pageSize: number) {
  const { createAssetService } = useContext(UseAssetsContext);
  const client = useAssetClient();
  const assetService = createAssetService(client);
  const search = searchText.trim();

  const query = useInfiniteQuery({
    queryKey: [
      'asset-feed',
      client.project,
      MODEL.externalId,
      MODEL.space,
      MODEL.version,
      MODEL.views.asset,
      pageSize,
      search,
    ],
    queryFn: ({ pageParam }: { pageParam: string | undefined }): Promise<AssetPage> =>
      search ? assetService.searchAssets(search) : assetService.listAssets(pageParam, pageSize),
    initialPageParam: undefined,
    getNextPageParam: (lastPage: AssetPage) => lastPage.nextCursor ?? undefined,
    staleTime: ASSET_QUERY_STALE_TIME_MS,
  });

  const pages = query.data?.pages ?? [];
  const hasPages = pages.length > 0;

  return {
    items: hasPages ? pages.flatMap((page) => page.items) : NO_ASSETS,
    isSearchTruncated: search !== '' && (pages[0]?.hasMore ?? false),
    canSeeMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    error: query.error,
    isError: query.isError,
    isFetching: query.isFetching,
    isPending: query.isPending,
    seeMore: () => void query.fetchNextPage(),
    retry: () => void (hasPages ? query.fetchNextPage() : query.refetch()),
  };
}

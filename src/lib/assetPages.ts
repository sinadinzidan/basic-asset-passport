import type { InfiniteData, UseInfiniteQueryResult } from '@tanstack/react-query';

import type { AssetListItem, AssetPage } from '../types/asset';

const NO_ASSETS: AssetListItem[] = [];

export function toAssetPagesState(query: UseInfiniteQueryResult<InfiniteData<AssetPage>>) {
  const pages = query.data?.pages ?? [];
  const hasPages = pages.length > 0;

  return {
    items: hasPages ? pages.flatMap((page) => page.items) : NO_ASSETS,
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

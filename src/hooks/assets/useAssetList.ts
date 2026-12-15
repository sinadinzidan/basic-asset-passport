import { useInfiniteQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../config/model';
import { ASSET_QUERY_STALE_TIME_MS } from '../../constants/assets';
import { createAssetService, type AssetService } from '../../services/assets/asset';
import type { AssetListItem, AssetListPosition } from '../../types/asset';
import type { AssetContextType } from '../../types/assetContext';
import type { LimitedList } from '../../types/list';

import { useAssetClient } from './useAssetClient';

export type AssetListService = Pick<AssetService, 'listAssetsByName' | 'searchAssets'>;

const defaultDeps: { createAssetService: (client: AssetContextType) => AssetListService } = {
  createAssetService,
};

export type UseAssetListContextType = typeof defaultDeps;
export const UseAssetListContext = createContext<UseAssetListContextType>(defaultDeps);

const NO_ASSETS: AssetListItem[] = [];

export function useAssetList(searchText: string, pageSize: number) {
  const { createAssetService } = useContext(UseAssetListContext);
  const client = useAssetClient();
  const assetService = createAssetService(client);
  const search = searchText.trim();

  const query = useInfiniteQuery({
    queryKey: [
      'asset-list',
      client.project,
      MODEL.externalId,
      MODEL.space,
      MODEL.version,
      MODEL.views.asset,
      pageSize,
      search,
    ],
    queryFn: ({
      pageParam,
    }: {
      pageParam: AssetListPosition | undefined;
    }): Promise<LimitedList<AssetListItem>> =>
      search
        ? assetService.searchAssets(search)
        : assetService.listAssetsByName(pageSize, pageParam),
    initialPageParam: undefined,
    getNextPageParam: (lastPage: LimitedList<AssetListItem>) =>
      search ? undefined : getNextPosition(lastPage),
    staleTime: ASSET_QUERY_STALE_TIME_MS,
  });

  const pages = query.data?.pages ?? [];

  return {
    items: pages.length > 0 ? pages.flatMap((page) => page.items) : NO_ASSETS,
    hasMore: pages[pages.length - 1]?.hasMore ?? false,
    canShowMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    error: query.error,
    isError: query.isError,
    isFetching: query.isFetching,
    isPending: query.isPending,
    showMore: () => void query.fetchNextPage(),
    retry: () => void query.refetch(),
  };
}

function getNextPosition({
  items,
  hasMore,
}: LimitedList<AssetListItem>): AssetListPosition | undefined {
  const last = items[items.length - 1];

  return hasMore && last ? { name: last.name, externalId: last.externalId } : undefined;
}

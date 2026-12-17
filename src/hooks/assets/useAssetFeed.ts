import { skipToken, useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../config/model';
import { ASSET_QUERY_STALE_TIME_MS } from '../../constants/assets';
import { AssetQueryKey } from '../../enums/assetQueryKey';
import { toAssetPagesState } from '../../lib/assetPages';
import { getInstanceKey } from '../../lib/instanceKey';
import { createAssetService, type AssetService } from '../../services/assets/asset';
import type { AssetPage } from '../../types/asset';
import type { AssetContextType } from '../../types/assetContext';

import { useAssetClient } from './useAssetClient';

export type AssetFeedService = Pick<
  AssetService,
  'findTreeTop' | 'listRootAssets' | 'searchAssets'
>;

const defaultDeps: { createAssetService: (client: AssetContextType) => AssetFeedService } = {
  createAssetService,
};

export type UseAssetFeedContextType = typeof defaultDeps;
export const UseAssetFeedContext = createContext<UseAssetFeedContextType>(defaultDeps);

type AssetFeedOptions = {
  searchText: string;
  pageSize: number;
  plantName?: string;
  isReady?: boolean;
};

export function useAssetFeed({
  searchText,
  pageSize,
  plantName,
  isReady = true,
}: AssetFeedOptions) {
  const { createAssetService } = useContext(UseAssetFeedContext);
  const client = useAssetClient();
  const assetService = createAssetService(client);
  const search = searchText.trim();
  const isTree = search.length === 0;

  const treeTop = useQuery({
    queryKey: [
      AssetQueryKey.ASSET_TREE_TOP,
      client.project,
      MODEL.externalId,
      MODEL.space,
      MODEL.version,
      MODEL.views.asset,
      plantName ?? null,
    ],
    queryFn: isReady && isTree ? () => assetService.findTreeTop(plantName) : skipToken,
    staleTime: ASSET_QUERY_STALE_TIME_MS,
  });

  const top = treeTop.data ?? null;
  const isTopKnown = !isTree || treeTop.isSuccess;

  const query = useInfiniteQuery({
    queryKey: [
      AssetQueryKey.ASSET_FEED,
      client.project,
      MODEL.externalId,
      MODEL.space,
      MODEL.version,
      MODEL.views.asset,
      pageSize,
      plantName ?? null,
      search,
      isTree && top ? getInstanceKey(top) : null,
    ],
    queryFn:
      isReady && isTopKnown
        ? ({ pageParam }: { pageParam: string | undefined }): Promise<AssetPage> =>
            search
              ? assetService.searchAssets(search, plantName)
              : assetService.listRootAssets({
                  cursor: pageParam,
                  pageSize,
                  plantName,
                  treeTop: top,
                })
        : skipToken,
    initialPageParam: undefined,
    getNextPageParam: (lastPage: AssetPage) => lastPage.nextCursor ?? undefined,
    staleTime: ASSET_QUERY_STALE_TIME_MS,
  });

  const pages = toAssetPagesState(query);
  const hasTopFailed = isTree && treeTop.isError;

  function retryTop(): void {
    void treeTop.refetch();
  }

  return {
    ...pages,
    error: hasTopFailed ? treeTop.error : pages.error,
    isError: hasTopFailed || pages.isError,
    isFetching: pages.isFetching || (isTree && treeTop.isFetching),
    isPending: pages.isPending && !hasTopFailed,
    retry: hasTopFailed ? retryTop : pages.retry,
    isSearchTruncated: search.length > 0 && (query.data?.pages[0]?.hasMore ?? false),
  };
}

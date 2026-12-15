import { skipToken, useInfiniteQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../config/model';
import { ASSET_QUERY_STALE_TIME_MS } from '../../constants/assets';
import { toAssetPagesState } from '../../lib/assetPages';
import { createAssetService, type AssetService } from '../../services/assets/asset';
import type { AssetPage } from '../../types/asset';
import type { AssetContextType } from '../../types/assetContext';

import { useAssetClient } from './useAssetClient';

export type AssetFeedService = Pick<AssetService, 'listRootAssets' | 'searchAssets'>;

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

  const query = useInfiniteQuery({
    queryKey: [
      'asset-feed',
      client.project,
      MODEL.externalId,
      MODEL.space,
      MODEL.version,
      MODEL.views.asset,
      pageSize,
      plantName ?? null,
      search,
    ],
    queryFn: isReady
      ? ({ pageParam }: { pageParam: string | undefined }): Promise<AssetPage> =>
          search
            ? assetService.searchAssets(search, plantName)
            : assetService.listRootAssets(pageParam, pageSize, plantName)
      : skipToken,
    initialPageParam: undefined,
    getNextPageParam: (lastPage: AssetPage) => lastPage.nextCursor ?? undefined,
    staleTime: ASSET_QUERY_STALE_TIME_MS,
  });

  const pages = toAssetPagesState(query);

  return {
    ...pages,
    isSearchTruncated: search.length > 0 && (query.data?.pages[0]?.hasMore ?? false),
  };
}

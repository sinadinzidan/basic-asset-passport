import { useInfiniteQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../config/model';
import { ASSET_QUERY_STALE_TIME_MS } from '../../constants/assets';
import { toAssetPagesState } from '../../lib/assetPages';
import { createAssetService, type AssetService } from '../../services/assets/asset';
import type { AssetIdentifier, AssetPage } from '../../types/asset';
import type { AssetContextType } from '../../types/assetContext';

import { useAssetClient } from './useAssetClient';

export type ChildAssetService = Pick<AssetService, 'listChildAssets'>;

const defaultDeps: { createAssetService: (client: AssetContextType) => ChildAssetService } = {
  createAssetService,
};

export type UseChildAssetsContextType = typeof defaultDeps;
export const UseChildAssetsContext = createContext<UseChildAssetsContextType>(defaultDeps);

export function useChildAssets(parent: AssetIdentifier, pageSize: number) {
  const { createAssetService } = useContext(UseChildAssetsContext);
  const client = useAssetClient();
  const assetService = createAssetService(client);

  const query = useInfiniteQuery({
    queryKey: [
      'asset-children',
      client.project,
      MODEL.externalId,
      MODEL.space,
      MODEL.version,
      MODEL.views.asset,
      pageSize,
      parent.space,
      parent.externalId,
    ],
    queryFn: ({ pageParam }: { pageParam: string | undefined }): Promise<AssetPage> =>
      assetService.listChildAssets(parent, pageParam, pageSize),
    initialPageParam: undefined,
    getNextPageParam: (lastPage: AssetPage) => lastPage.nextCursor ?? undefined,
    staleTime: ASSET_QUERY_STALE_TIME_MS,
  });

  return toAssetPagesState(query);
}

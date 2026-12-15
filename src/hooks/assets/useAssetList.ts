import { useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../config/model';
import { ASSET_QUERY_STALE_TIME_MS } from '../../constants/assets';
import { isKeyOfList } from '../../lib/queryKeys';
import { toQueryState } from '../../lib/queryState';
import { createAssetService, type AssetService } from '../../services/assets/asset';
import type { AssetContextType } from '../../types/assetContext';

import { useAssetClient } from './useAssetClient';

const defaultDeps: {
  createAssetService: (client: AssetContextType) => Pick<AssetService, 'listAssetsByName'>;
} = { createAssetService };

export type UseAssetListContextType = typeof defaultDeps;
export const UseAssetListContext = createContext<UseAssetListContextType>(defaultDeps);

export function useAssetList(searchText: string, limit: number) {
  const { createAssetService } = useContext(UseAssetListContext);
  const client = useAssetClient();
  const assetService = createAssetService(client);
  const search = searchText.trim();

  const listKey = [
    'asset-list',
    client.project,
    MODEL.externalId,
    MODEL.space,
    MODEL.version,
    MODEL.views.asset,
    search,
  ];

  const query = useQuery({
    queryKey: [...listKey, limit],
    queryFn: () => assetService.listAssetsByName(limit, search),
    staleTime: ASSET_QUERY_STALE_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isKeyOfList(previousQuery?.queryKey, listKey) ? previousData : undefined,
  });

  return toQueryState(query);
}

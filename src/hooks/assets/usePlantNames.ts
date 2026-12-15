import { useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../config/model';
import { ASSET_QUERY_STALE_TIME_MS } from '../../constants/assets';
import { sortPlantNames } from '../../lib/plants';
import { toQueryState } from '../../lib/queryState';
import { createAssetService, type AssetService } from '../../services/assets/asset';
import type { AssetContextType } from '../../types/assetContext';

import { useAssetClient } from './useAssetClient';

export type PlantNameService = Pick<AssetService, 'listPlantNames'>;

const defaultDeps: { createAssetService: (client: AssetContextType) => PlantNameService } = {
  createAssetService,
};

export type UsePlantNamesContextType = typeof defaultDeps;
export const UsePlantNamesContext = createContext<UsePlantNamesContextType>(defaultDeps);

export function usePlantNames() {
  const { createAssetService } = useContext(UsePlantNamesContext);
  const client = useAssetClient();
  const assetService = createAssetService(client);

  const query = useQuery({
    queryKey: [
      'asset-plants',
      client.project,
      MODEL.externalId,
      MODEL.space,
      MODEL.version,
      MODEL.views.asset,
    ],
    queryFn: () => assetService.listPlantNames(),
    select: sortPlantNames,
    staleTime: ASSET_QUERY_STALE_TIME_MS,
  });

  return toQueryState(query);
}

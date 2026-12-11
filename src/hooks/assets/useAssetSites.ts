import { useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../config/model';
import { ASSET_SITE_QUERY_STALE_TIME_MS } from '../../constants/assets';
import { toQueryState } from '../../lib/queryState';
import { createAssetSiteService } from '../../services/assets/assetSites';

import { useAssetClient } from './useAssetClient';

const defaultDeps = { createAssetSiteService };

export type UseAssetSitesContextType = typeof defaultDeps;
export const UseAssetSitesContext = createContext<UseAssetSitesContextType>(defaultDeps);

export function useAssetSites() {
  const { createAssetSiteService } = useContext(UseAssetSitesContext);
  const client = useAssetClient();
  const siteService = createAssetSiteService(client);

  const query = useQuery({
    queryKey: [
      'asset-sites',
      client.project,
      MODEL.externalId,
      MODEL.space,
      MODEL.version,
      MODEL.views.asset,
    ],
    queryFn: () => siteService.listSites(),
    staleTime: ASSET_SITE_QUERY_STALE_TIME_MS,
  });

  return toQueryState(query);
}

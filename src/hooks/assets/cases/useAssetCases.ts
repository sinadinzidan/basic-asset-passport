import { useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../../config/model';
import { CASE_QUERY_LIMIT, CASE_QUERY_STALE_TIME_MS } from '../../../constants/cases';
import { isKeyOfList } from '../../../lib/queryKeys';
import { toQueryState } from '../../../lib/queryState';
import type { AssetCaseService } from '../../../services/assets/cases/assetCase';
import { createDefaultAssetCaseService } from '../../../services/assets/cases/defaultAssetCase';
import type { AssetIdentifier } from '../../../types/asset';
import type { AssetContextType } from '../../../types/assetContext';
import { useAssetClient } from '../useAssetClient';

const defaultDeps: {
  createAssetCaseService: (client: AssetContextType) => Pick<AssetCaseService, 'listAssetCases'>;
} = { createAssetCaseService: createDefaultAssetCaseService };

export type UseAssetCasesContextType = typeof defaultDeps;
export const UseAssetCasesContext = createContext<UseAssetCasesContextType>(defaultDeps);

export function getAssetCasesQueryKey(project: string, assetIdentifier: AssetIdentifier) {
  return [
    'asset-cases',
    project,
    MODEL.space,
    MODEL.externalId,
    MODEL.version,
    MODEL.views.case,
    assetIdentifier.space,
    assetIdentifier.externalId,
  ];
}

export function useAssetCases(assetIdentifier: AssetIdentifier, limit: number = CASE_QUERY_LIMIT) {
  const { createAssetCaseService } = useContext(UseAssetCasesContext);
  const client = useAssetClient();
  const caseService = createAssetCaseService(client);

  const listKey = getAssetCasesQueryKey(client.project, assetIdentifier);

  const query = useQuery({
    queryKey: [...listKey, limit],
    queryFn: () => caseService.listAssetCases(assetIdentifier, limit),
    staleTime: CASE_QUERY_STALE_TIME_MS,
    placeholderData: (previousData, previousQuery) =>
      isKeyOfList(previousQuery?.queryKey, listKey) ? previousData : undefined,
  });

  return toQueryState(query);
}

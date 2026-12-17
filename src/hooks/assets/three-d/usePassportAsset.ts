import { skipToken, useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../../config/model';
import { THREE_D_QUERY_STALE_TIME_MS } from '../../../constants/threeD';
import { ThreeDQueryKey } from '../../../enums/threeDQueryKey';
import { toQueryState } from '../../../lib/queryState';
import { toPassportAssetReference } from '../../../lib/twin/toPassportAssetReference';
import {
  createPassportAssetLookupService,
  type PassportAssetLookupService,
} from '../../../services/assets/three-d/passportAssetLookup';
import type { AssetContextType } from '../../../types/assetContext';
import type { TwinSceneAsset } from '../../../types/scene';
import { useAssetClient } from '../useAssetClient';

const defaultDeps: {
  createPassportAssetLookupService: (
    client: AssetContextType,
  ) => Pick<PassportAssetLookupService, 'findPassportAsset'>;
} = { createPassportAssetLookupService };

export type UsePassportAssetContextType = typeof defaultDeps;
export const UsePassportAssetContext = createContext<UsePassportAssetContextType>(defaultDeps);

export function usePassportAsset(asset: TwinSceneAsset | undefined) {
  const { createPassportAssetLookupService } = useContext(UsePassportAssetContext);
  const client = useAssetClient();
  const lookupService = createPassportAssetLookupService(client);

  const query = useQuery({
    queryKey: [
      ThreeDQueryKey.THREE_D_PASSPORT_ASSET,
      client.project,
      MODEL.space,
      MODEL.externalId,
      MODEL.version,
      asset?.assetKey,
    ],
    queryFn:
      asset === undefined
        ? skipToken
        : async () =>
            (await lookupService.findPassportAsset(toPassportAssetReference(asset))) ?? null,
    staleTime: THREE_D_QUERY_STALE_TIME_MS,
  });
  const state = toQueryState(query);

  return { ...state, data: state.data ?? undefined };
}

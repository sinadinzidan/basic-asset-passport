import { skipToken, useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../../config/model';
import { CRITICALITY_PIN_STALE_TIME_MS } from '../../../constants/threeD';
import { ThreeDQueryKey } from '../../../enums/threeDQueryKey';
import { parseInstanceKey } from '../../../lib/instanceKey';
import { toQueryState, type QueryState } from '../../../lib/queryState';
import { readSceneAssetLabels } from '../../../lib/twin/readSceneAssetLabels';
import { toCriticalityPins } from '../../../lib/twin/toCriticalityPins';
import { createAssetService, type AssetService } from '../../../services/assets/asset';
import type { AssetContextType } from '../../../types/assetContext';
import type { TwinSceneAsset } from '../../../types/scene';
import type { CriticalityPin } from '../../../types/twin';
import { useAssetClient } from '../useAssetClient';

export type SceneCriticalityService = Pick<AssetService, 'listHighCriticalityAssets'>;

const defaultDeps: {
  createAssetService: (client: AssetContextType) => SceneCriticalityService;
} = { createAssetService };

export type UseSceneCriticalityPinsContextType = typeof defaultDeps;
export const UseSceneCriticalityPinsContext =
  createContext<UseSceneCriticalityPinsContextType>(defaultDeps);

type UseSceneCriticalityPinsOptions = {
  sceneKey?: string;
  assets: TwinSceneAsset[];
  plantName?: string;
  isEnabled: boolean;
};

export function useSceneCriticalityPins({
  sceneKey,
  assets,
  plantName,
  isEnabled,
}: UseSceneCriticalityPinsOptions): QueryState<CriticalityPin[]> {
  const { createAssetService } = useContext(UseSceneCriticalityPinsContext);
  const client = useAssetClient();
  const assetService = createAssetService(client);

  const query = useQuery({
    queryKey: [
      ThreeDQueryKey.THREE_D_CRITICALITY_PINS,
      client.project,
      MODEL.externalId,
      MODEL.views.asset,
      sceneKey,
      [...new Set(assets.map((asset) => asset.revisionId))],
      assets.length,
      plantName,
    ],
    queryFn: isEnabled
      ? async () => {
          const registerAssets = await assetService.listHighCriticalityAssets(
            [...new Set(assets.map((asset) => asset.assetKey))].flatMap((key) => {
              const asset = parseInstanceKey(key);

              return asset ? [asset] : [];
            }),
            readSceneAssetLabels(assets),
            plantName,
          );

          return toCriticalityPins(assets, registerAssets);
        }
      : skipToken,
    staleTime: CRITICALITY_PIN_STALE_TIME_MS,
  });

  return { ...toQueryState(query), isPending: isEnabled && query.isPending };
}

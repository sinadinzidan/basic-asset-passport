import { skipToken, useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../../config/model';
import { ASSET_QUERY_STALE_TIME_MS } from '../../../constants/assets';
import { ThreeDQueryKey } from '../../../enums/threeDQueryKey';
import { parseInstanceKey } from '../../../lib/instanceKey';
import { createAssetService, type AssetService } from '../../../services/assets/asset';
import type { AssetBranchItem } from '../../../types/asset';
import type { AssetContextType } from '../../../types/assetContext';
import { useAssetClient } from '../useAssetClient';

const NO_LABELS: string[] = [];

export type SceneAssetBranchService = Pick<AssetService, 'listAssetBranches'>;

const defaultDeps: {
  createAssetService: (client: AssetContextType) => SceneAssetBranchService;
} = { createAssetService };

export type UseSceneAssetBranchesContextType = typeof defaultDeps;
export const UseSceneAssetBranchesContext =
  createContext<UseSceneAssetBranchesContextType>(defaultDeps);

type UseSceneAssetBranchesOptions = {
  sceneKey?: string;
  assetKeys: string[];
  labels?: string[];
  plantName?: string;
  isEnabled?: boolean;
};

export type SceneAssetBranchesState = {
  data: AssetBranchItem[] | undefined;
  error: Error | undefined;
  isPending: boolean;
  isFetching: boolean;
  retry: () => void;
};

export function useSceneAssetBranches({
  sceneKey,
  assetKeys,
  labels = NO_LABELS,
  plantName,
  isEnabled = true,
}: UseSceneAssetBranchesOptions): SceneAssetBranchesState {
  const { createAssetService } = useContext(UseSceneAssetBranchesContext);
  const client = useAssetClient();
  const assetService = createAssetService(client);

  const query = useQuery({
    queryKey: [
      ThreeDQueryKey.THREE_D_ASSET_BRANCHES,
      client.project,
      MODEL.externalId,
      MODEL.views.asset,
      sceneKey,
      assetKeys,
      labels,
      plantName,
    ],
    queryFn: isEnabled
      ? () =>
          assetService.listAssetBranches(
            assetKeys.flatMap((key) => {
              const asset = parseInstanceKey(key);

              return asset ? [asset] : [];
            }),
            labels,
            plantName,
          )
      : skipToken,
    staleTime: ASSET_QUERY_STALE_TIME_MS,
  });

  return {
    data: query.data,
    error: query.error ?? undefined,
    isPending: isEnabled && query.isPending,
    isFetching: query.isFetching,
    retry: () => void query.refetch(),
  };
}

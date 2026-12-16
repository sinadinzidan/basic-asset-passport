import { skipToken, useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { MODEL } from '../../../config/model';
import { DIAGRAM_QUERY_STALE_TIME_MS } from '../../../constants/diagrams';
import { ThreeDQueryKey } from '../../../enums/threeDQueryKey';
import { parseInstanceKey } from '../../../lib/instanceKey';
import { createAssetService, type AssetService } from '../../../services/assets/asset';
import { createPlantDiagramService } from '../../../services/assets/diagrams/plantDiagrams';
import type { AssetContextType } from '../../../types/assetContext';
import type { AssetDiagram } from '../../../types/assetDiagram';
import { useAssetClient } from '../useAssetClient';

import { useDiagramContext } from './useDiagramContext';

export type PlantDiagramAssetService = Pick<AssetService, 'listAssets'>;

const defaultDeps: {
  createAssetService: (client: AssetContextType) => PlantDiagramAssetService;
} = { createAssetService };

export type UsePlantDiagramsContextType = typeof defaultDeps;
export const UsePlantDiagramsContext = createContext<UsePlantDiagramsContextType>(defaultDeps);

type UsePlantDiagramsOptions = {
  plantName: string | undefined;
  assetKeys: string[];
  isEnabled?: boolean;
};

export type PlantDiagramsState = {
  data: AssetDiagram[] | undefined;
  error: Error | undefined;
  isPending: boolean;
  isError: boolean;
  isFetching: boolean;
  retry: () => void;
};

export function usePlantDiagrams({
  plantName,
  assetKeys,
  isEnabled = true,
}: UsePlantDiagramsOptions): PlantDiagramsState {
  const { createAssetService } = useContext(UsePlantDiagramsContext);
  const { repository } = useDiagramContext();
  const client = useAssetClient();

  const query = useQuery({
    queryKey: [
      ThreeDQueryKey.THREE_D_PLANT_DIAGRAMS,
      client.project,
      MODEL.externalId,
      MODEL.views.asset,
      plantName,
      assetKeys,
    ],
    queryFn: isEnabled
      ? () =>
          createPlantDiagramService({
            assetService: createAssetService(client),
            diagramRepository: repository,
          }).listPlantDiagrams(
            plantName,
            assetKeys.flatMap((key) => {
              const asset = parseInstanceKey(key);

              return asset ? [asset] : [];
            }),
          )
      : skipToken,
    staleTime: DIAGRAM_QUERY_STALE_TIME_MS,
  });

  return {
    data: query.data,
    error: query.error ?? undefined,
    isPending: isEnabled && query.isPending,
    isError: query.isError,
    isFetching: query.isFetching,
    retry: () => void query.refetch(),
  };
}

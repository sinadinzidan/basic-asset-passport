import { useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { THREE_D_QUERY_STALE_TIME_MS } from '../../../constants/threeD';
import { ThreeDQueryKey } from '../../../enums/threeDQueryKey';
import { toQueryState } from '../../../lib/queryState';
import { createSceneRepository } from '../../../services/assets/three-d/sceneRepository';

import { useThreeDClient } from './useThreeDClient';

const defaultDeps = { createSceneRepository };

export type UseTwinScenesContextType = typeof defaultDeps;
export const UseTwinScenesContext = createContext<UseTwinScenesContextType>(defaultDeps);

export function useTwinScenes() {
  const { createSceneRepository } = useContext(UseTwinScenesContext);
  const client = useThreeDClient();
  const sceneRepository = createSceneRepository(client);

  const query = useQuery({
    queryKey: [ThreeDQueryKey.THREE_D_SCENES, client.project],
    queryFn: () => sceneRepository.listScenes(),
    staleTime: THREE_D_QUERY_STALE_TIME_MS,
  });

  return toQueryState(query);
}

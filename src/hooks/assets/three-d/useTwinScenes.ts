import { useQuery } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { SCENE_LIST_STALE_TIME_MS } from '../../../constants/threeD';
import { ThreeDQueryKey } from '../../../enums/threeDQueryKey';
import { toQueryState } from '../../../lib/queryState';
import {
  createSceneRepository,
  type SceneRepository,
} from '../../../services/assets/three-d/sceneRepository';
import type { SceneClient } from '../../../types/threeDContext';

import { useThreeDClient } from './useThreeDClient';

const defaultDeps: {
  createSceneRepository: (client: SceneClient) => Pick<SceneRepository, 'listScenes'>;
} = { createSceneRepository };

export type UseTwinScenesContextType = typeof defaultDeps;
export const UseTwinScenesContext = createContext<UseTwinScenesContextType>(defaultDeps);

export function useTwinScenes() {
  const { createSceneRepository } = useContext(UseTwinScenesContext);
  const client = useThreeDClient();
  const sceneRepository = createSceneRepository(client);

  const query = useQuery({
    queryKey: [ThreeDQueryKey.THREE_D_SCENES, client.project],
    queryFn: () => sceneRepository.listScenes(),
    staleTime: SCENE_LIST_STALE_TIME_MS,
  });

  return toQueryState(query);
}

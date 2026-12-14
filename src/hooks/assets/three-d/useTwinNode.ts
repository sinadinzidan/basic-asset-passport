import { skipToken, useQuery } from '@tanstack/react-query';
import { createContext, useContext, useMemo } from 'react';

import { THREE_D_QUERY_STALE_TIME_MS } from '../../../constants/threeD';
import { ThreeDQueryKey } from '../../../enums/threeDQueryKey';
import { toQueryState } from '../../../lib/queryState';
import { createThreeDModelRepository } from '../../../services/assets/three-d/threeDModelRepository';
import type { TwinModelReference } from '../../../types/twin';

import { useThreeDClient } from './useThreeDClient';

const defaultDeps = { createThreeDModelRepository };

export type UseTwinNodeContextType = typeof defaultDeps;
export const UseTwinNodeContext = createContext<UseTwinNodeContextType>(defaultDeps);

export function useTwinNode(reference: TwinModelReference | undefined, nodeId: number | undefined) {
  const { createThreeDModelRepository } = useContext(UseTwinNodeContext);
  const client = useThreeDClient();
  const modelRepository = useMemo(
    () => createThreeDModelRepository(client),
    [createThreeDModelRepository, client],
  );

  const query = useQuery({
    queryKey: [
      ThreeDQueryKey.THREE_D_NODE,
      client.project,
      reference?.modelId,
      reference?.revisionId,
      nodeId,
    ],
    queryFn:
      reference === undefined || nodeId === undefined
        ? skipToken
        : async () => (await modelRepository.getNode(reference, nodeId)) ?? null,
    staleTime: THREE_D_QUERY_STALE_TIME_MS,
  });
  const state = toQueryState(query);

  return { ...state, data: state.data ?? undefined };
}

import { useQueries } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { THREE_D_QUERY_STALE_TIME_MS } from '../../../constants/threeD';
import { ThreeDQueryKey } from '../../../enums/threeDQueryKey';
import type { QueryState } from '../../../lib/queryState';
import {
  createThreeDModelRepository,
  type ThreeDModelRepository,
} from '../../../services/assets/three-d/threeDModelRepository';
import type { TwinSceneContext } from '../../../types/scene';
import type { ThreeDClient } from '../../../types/threeDContext';
import type { TwinModelReference } from '../../../types/twin';

import { useThreeDClient } from './useThreeDClient';

const defaultDeps: {
  createThreeDModelRepository: (client: ThreeDClient) => Pick<ThreeDModelRepository, 'loadContext'>;
} = { createThreeDModelRepository };

export type UseTwinSceneContextContextType = typeof defaultDeps;
export const UseTwinSceneContextContext =
  createContext<UseTwinSceneContextContextType>(defaultDeps);

export function useTwinSceneContext(
  references: TwinModelReference[],
): QueryState<TwinSceneContext> {
  const { createThreeDModelRepository } = useContext(UseTwinSceneContextContext);
  const client = useThreeDClient();
  const modelRepository = createThreeDModelRepository(client);

  return useQueries({
    queries: references.map(({ modelId, revisionId }) => ({
      queryKey: [ThreeDQueryKey.THREE_D_CONTEXT, client.project, modelId, revisionId] as const,
      queryFn: async (): Promise<TwinSceneContext> => {
        const context = await modelRepository.loadContext({ modelId, revisionId });

        return {
          assets: context.assets.map((asset) => ({ ...asset, revisionId })),
          mappings: context.mappings.map((mapping) => ({ ...mapping, revisionId })),
        };
      },
      staleTime: THREE_D_QUERY_STALE_TIME_MS,
    })),
    combine: (results) => {
      const isPending = results.some((result) => result.isPending);

      return {
        data: isPending
          ? undefined
          : {
              assets: results.flatMap((result) => result.data?.assets ?? []),
              mappings: results.flatMap((result) => result.data?.mappings ?? []),
            },
        error: results.find((result) => result.error)?.error ?? null,
        isPending,
        isError: results.some((result) => result.isError),
        isFetching: results.some((result) => result.isFetching),
        isLoadingMore: false,
        retry: () => {
          for (const result of results) {
            if (result.isError) {
              void result.refetch();
            }
          }
        },
      };
    },
  });
}

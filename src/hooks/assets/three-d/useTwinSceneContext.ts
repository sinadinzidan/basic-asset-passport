import { useQueries } from '@tanstack/react-query';
import { createContext, useContext, useMemo } from 'react';

import { THREE_D_QUERY_STALE_TIME_MS } from '../../../constants/threeD';
import { ThreeDQueryKey } from '../../../enums/threeDQueryKey';
import { createThreeDModelRepository } from '../../../services/assets/three-d/threeDModelRepository';
import type { TwinSceneContext } from '../../../types/scene';
import type { TwinModelReference } from '../../../types/twin';

import { useThreeDClient } from './useThreeDClient';

const defaultDeps = { createThreeDModelRepository };

export type UseTwinSceneContextContextType = typeof defaultDeps;
export const UseTwinSceneContextContext =
  createContext<UseTwinSceneContextContextType>(defaultDeps);

export type TwinSceneContextState = {
  data: TwinSceneContext | undefined;
  error: Error | undefined;
  isPending: boolean;
  isFetching: boolean;
  retry: () => void;
};

export function useTwinSceneContext(references: TwinModelReference[]): TwinSceneContextState {
  const { createThreeDModelRepository } = useContext(UseTwinSceneContextContext);
  const client = useThreeDClient();
  const modelRepository = useMemo(
    () => createThreeDModelRepository(client),
    [createThreeDModelRepository, client],
  );

  return useQueries({
    queries: references.map((reference) => ({
      queryKey: [
        ThreeDQueryKey.THREE_D_CONTEXT,
        client.project,
        reference.modelId,
        reference.revisionId,
      ] as const,
      queryFn: () =>
        modelRepository.loadContext({
          modelId: reference.modelId,
          revisionId: reference.revisionId,
        }),
      staleTime: THREE_D_QUERY_STALE_TIME_MS,
    })),
    combine: (results) => {
      const isPending = results.some((result) => result.isPending);

      return {
        data: isPending
          ? undefined
          : {
              assets: results.flatMap((result, index) =>
                (result.data?.assets ?? []).map((asset) => ({
                  ...asset,
                  revisionId: references[index]?.revisionId ?? 0,
                })),
              ),
              mappings: results.flatMap((result, index) =>
                (result.data?.mappings ?? []).map((mapping) => ({
                  ...mapping,
                  revisionId: references[index]?.revisionId ?? 0,
                })),
              ),
            },
        error: results.find((result) => result.error)?.error ?? undefined,
        isPending,
        isFetching: results.some((result) => result.isFetching),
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

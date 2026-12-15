import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createContext, useContext } from 'react';

import { CASE_CREATED_MESSAGE } from '../../../constants/cases';
import type { AssetCaseService } from '../../../services/assets/cases/assetCase';
import { createDefaultAssetCaseService } from '../../../services/assets/cases/defaultAssetCase';
import type { AssetIdentifier } from '../../../types/asset';
import type { AssetContextType } from '../../../types/assetContext';
import type { NewAssetCase } from '../../../types/case';
import { useSuccessToast } from '../../general/useSuccessToast';
import { useAssetClient } from '../useAssetClient';

import { getAssetCasesQueryKey } from './useAssetCases';

const defaultDeps: {
  createAssetCaseService: (client: AssetContextType) => Pick<AssetCaseService, 'createAssetCase'>;
} = { createAssetCaseService: createDefaultAssetCaseService };

export type UseAddAssetCaseContextType = typeof defaultDeps;
export const UseAddAssetCaseContext = createContext<UseAddAssetCaseContextType>(defaultDeps);

export function useAddAssetCase(assetIdentifier: AssetIdentifier) {
  const { createAssetCaseService } = useContext(UseAddAssetCaseContext);
  const client = useAssetClient();
  const queryClient = useQueryClient();
  const showSuccessToast = useSuccessToast();
  const caseService = createAssetCaseService(client);

  const mutation = useMutation({
    mutationFn: (input: NewAssetCase) => caseService.createAssetCase(assetIdentifier, input),
    onSuccess: () => {
      showSuccessToast(CASE_CREATED_MESSAGE);

      return queryClient.invalidateQueries({
        queryKey: getAssetCasesQueryKey(client.project, assetIdentifier),
      });
    },
  });

  return {
    addCase: mutation.mutateAsync,
    isAdding: mutation.isPending,
    error: mutation.error,
    discardError: mutation.reset,
  };
}

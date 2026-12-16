import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
  DIAGRAM_QUERY_STALE_TIME_MS,
  formatDiagramsAddedMessage,
  formatDiagramsLookupFailedMessage,
  formatNoDiagramsMessage,
} from '../../../../constants/diagrams';
import { getErrorReason } from '../../../../lib/errorReason';
import type { AssetIdentifier } from '../../../../types/asset';
import type { AssetDiagram } from '../../../../types/assetDiagram';
import { useNavigationState } from '../../../general/useNavigationState';
import { useNoticeToast } from '../../../general/useNoticeToast';
import { useSuccessToast } from '../../../general/useSuccessToast';
import { useAssetClient } from '../../useAssetClient';
import { getAssetDiagramsQueryKey } from '../useAssetDiagrams';
import { useDiagramContext } from '../useDiagramContext';

export function useAddAssetDiagramsViewModel(asset: AssetIdentifier, name: string) {
  const { repository } = useDiagramContext();
  const { project } = useAssetClient();
  const queryClient = useQueryClient();
  const showSuccess = useSuccessToast();
  const { showInfo, showError } = useNoticeToast();
  const addTwinCanvasDiagrams = useNavigationState((store) => store.actions.addTwinCanvasDiagrams);

  const mutation = useMutation({
    mutationFn: () =>
      queryClient.fetchQuery({
        queryKey: getAssetDiagramsQueryKey(project, [asset]),
        queryFn: () => repository.findAssetDiagrams([asset]),
        staleTime: DIAGRAM_QUERY_STALE_TIME_MS,
      }),
    onSuccess: (diagrams: AssetDiagram[]) => {
      if (diagrams.length === 0) {
        showInfo(formatNoDiagramsMessage(name));

        return;
      }

      addTwinCanvasDiagrams(diagrams.map(({ file, pages }) => ({ ...file, pages })));
      showSuccess(formatDiagramsAddedMessage(diagrams.length, name));
    },
    onError: (error: Error) =>
      showError(formatDiagramsLookupFailedMessage(name, getErrorReason(error))),
  });

  async function add(): Promise<void> {
    await mutation.mutateAsync().catch(() => undefined);
  }

  return {
    isAdding: mutation.isPending,
    add,
  };
}

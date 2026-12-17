import {
  DIAGRAM_FIRST_PAGE,
  DIAGRAM_LOOKING_UP_HINT,
  DIAGRAM_LOOKUP_FAILED_HINT,
  DIAGRAM_NONE_HINT,
} from '../../../../constants/diagrams';
import { getErrorReason } from '../../../../lib/errorReason';
import { getInstanceKey } from '../../../../lib/instanceKey';
import type { AssetIdentifier } from '../../../../types/asset';
import type { AssetDiagram } from '../../../../types/assetDiagram';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetDiagrams } from '../useAssetDiagrams';
import { useDiagramDrawing } from '../useDiagramDrawing';

const NO_DIAGRAMS: AssetDiagram[] = [];

export type ThreeDDiagramViewModel = ReturnType<typeof useThreeDDiagramViewModel>;

export function useThreeDDiagramViewModel(assets: AssetIdentifier[]) {
  const twinDiagram = useNavigationState((store) => store.navigationState.twinDiagram);
  const changeTwinDiagram = useNavigationState((store) => store.actions.changeTwinDiagram);
  const openAsset = useNavigationState((store) => store.actions.selectAsset);
  const lookup = useAssetDiagrams(assets);
  const drawing = useDiagramDrawing(twinDiagram);

  const assetKeys = new Set(assets.map(getInstanceKey));
  const diagrams = lookup.data ?? NO_DIAGRAMS;
  const activeKey = twinDiagram ? getInstanceKey(twinDiagram) : undefined;
  const activeDiagram = diagrams.find((diagram) => diagram.key === activeKey);

  function openDiagram(diagram: AssetDiagram | undefined): void {
    if (!diagram) return;

    changeTwinDiagram({ ...diagram.file, page: diagram.pages[0] ?? DIAGRAM_FIRST_PAGE });
  }

  function open(): void {
    openDiagram(diagrams[0]);
  }

  function changeDiagram(key: string): void {
    openDiagram(diagrams.find((diagram) => diagram.key === key));
  }

  function changePage(page: number): void {
    if (twinDiagram && page !== twinDiagram.page) changeTwinDiagram({ ...twinDiagram, page });
  }

  function close(): void {
    changeTwinDiagram(null);
  }

  function isSelectedAsset(asset: AssetIdentifier): boolean {
    return assetKeys.has(getInstanceKey(asset));
  }

  return {
    canShow: diagrams.length > 0,
    isLookingUp: lookup.isPending,
    hint: getHint(lookup.isPending, lookup.isError, diagrams.length),
    open,
    isOpen: twinDiagram !== undefined,
    diagrams,
    activeKey,
    title: activeDiagram?.name ?? twinDiagram?.externalId ?? '',
    page: twinDiagram?.page ?? DIAGRAM_FIRST_PAGE,
    drawing: drawing.data,
    isLoadingDrawing: !drawing.isError && (drawing.isPending || drawing.data === undefined),
    drawingError: drawing.isError ? drawing.error : null,
    drawingReason: getErrorReason(drawing.error),
    isRetryingDrawing: drawing.isFetching,
    retryDrawing: drawing.retry,
    changeDiagram,
    changePage,
    close,
    openAsset,
    isSelectedAsset,
  };
}

function getHint(isPending: boolean, isError: boolean, count: number): string | undefined {
  if (isPending) return DIAGRAM_LOOKING_UP_HINT;

  if (isError) return DIAGRAM_LOOKUP_FAILED_HINT;

  return count === 0 ? DIAGRAM_NONE_HINT : undefined;
}

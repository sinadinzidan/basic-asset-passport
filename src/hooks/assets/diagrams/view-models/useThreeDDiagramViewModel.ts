import {
  DIAGRAM_FIRST_PAGE,
  DIAGRAM_LOOKING_UP_HINT,
  DIAGRAM_LOOKUP_FAILED_HINT,
  DIAGRAM_NONE_HINT,
} from '../../../../constants/diagrams';
import { getInstanceKey } from '../../../../lib/instanceKey';
import { toPassportAssetReference } from '../../../../lib/twin/toPassportAssetReference';
import type { AssetIdentifier } from '../../../../types/asset';
import type { AssetDiagram } from '../../../../types/assetDiagram';
import type { TwinSceneAsset } from '../../../../types/scene';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetDiagrams } from '../useAssetDiagrams';
import { useDiagramContext } from '../useDiagramContext';
import { useDiagramDrawing } from '../useDiagramDrawing';

const NO_DIAGRAMS: AssetDiagram[] = [];

export function useThreeDDiagramViewModel(
  sceneAsset: TwinSceneAsset,
  passportAsset: AssetIdentifier | undefined,
) {
  const { fileClient } = useDiagramContext();
  const twinDiagram = useNavigationState((store) => store.navigationState.twinDiagram);
  const changeTwinDiagram = useNavigationState((store) => store.actions.changeTwinDiagram);
  const openAsset = useNavigationState((store) => store.actions.selectAsset);

  const assets = toLookupAssets(sceneAsset, passportAsset);
  const assetKeys = new Set(assets.map(getInstanceKey));
  const lookup = useAssetDiagrams(assets);
  const diagrams = lookup.data ?? NO_DIAGRAMS;
  const drawing = useDiagramDrawing(twinDiagram);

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
    isLoadingDrawing: drawing.isPending,
    drawingError: drawing.isError ? drawing.error : null,
    retryDrawing: drawing.retry,
    fileClient,
    changeDiagram,
    changePage,
    close,
    openAsset,
    isSelectedAsset,
  };
}

function toLookupAssets(
  sceneAsset: TwinSceneAsset,
  passportAsset: AssetIdentifier | undefined,
): AssetIdentifier[] {
  const { space, externalId } = toPassportAssetReference(sceneAsset);
  const sceneIdentifier = { space, externalId };

  return passportAsset && getInstanceKey(passportAsset) !== getInstanceKey(sceneIdentifier)
    ? [sceneIdentifier, { space: passportAsset.space, externalId: passportAsset.externalId }]
    : [sceneIdentifier];
}

function getHint(isPending: boolean, isError: boolean, count: number): string | undefined {
  if (isPending) return DIAGRAM_LOOKING_UP_HINT;

  if (isError) return DIAGRAM_LOOKUP_FAILED_HINT;

  return count === 0 ? DIAGRAM_NONE_HINT : undefined;
}

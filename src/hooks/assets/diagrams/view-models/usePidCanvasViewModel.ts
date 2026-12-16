import { compareDiagramNames } from '../../../../lib/diagramNames';
import { getInstanceKey } from '../../../../lib/instanceKey';
import type { AssetIdentifier } from '../../../../types/asset';
import type { TwinCanvasDiagram } from '../../../../types/navigation';
import { useNavigationState } from '../../../general/useNavigationState';
import { useDiagramContext } from '../useDiagramContext';
import { useDiagramNames } from '../useDiagramNames';

export type PidCanvasTile = {
  key: string;
  file: AssetIdentifier;
  name: string;
  page: number;
};

type PidCanvasViewModelOptions = {
  selectedAsset: AssetIdentifier | undefined;
};

const NO_DIAGRAMS: TwinCanvasDiagram[] = [];

export function usePidCanvasViewModel({ selectedAsset }: PidCanvasViewModelOptions) {
  const { fileClient } = useDiagramContext();
  const diagrams = useNavigationState(
    (store) => store.navigationState.twinCanvasDiagrams ?? NO_DIAGRAMS,
  );
  const { findAssetInThreeD, removeTwinCanvasDiagram, clearTwinCanvasDiagrams } =
    useNavigationState((store) => store.actions);
  const names = useDiagramNames(diagrams);

  const nameByKey = new Map((names.data ?? []).map(({ key, name }) => [key, name]));
  const selectedKey = selectedAsset ? getInstanceKey(selectedAsset) : undefined;

  const tiles = diagrams
    .map((diagram) => ({
      diagram,
      name: nameByKey.get(getInstanceKey(diagram)) ?? diagram.externalId,
    }))
    .sort((first, second) => compareDiagramNames(first.name, second.name))
    .flatMap(({ diagram, name }) =>
      diagram.pages.map((page) => ({
        key: `${getInstanceKey(diagram)}#${page}`,
        file: { space: diagram.space, externalId: diagram.externalId },
        name,
        page,
      })),
    );

  function isSelectedAsset(asset: AssetIdentifier): boolean {
    return getInstanceKey(asset) === selectedKey;
  }

  return {
    tiles,
    isEmpty: diagrams.length === 0,
    fileClient,
    isSelectedAsset,
    selectAsset: findAssetInThreeD,
    removeDiagram: removeTwinCanvasDiagram,
    clear: clearTwinCanvasDiagrams,
  };
}

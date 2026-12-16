import { DIAGRAM_FIRST_PAGE } from '../../../../constants/diagrams';
import { getInstanceKey } from '../../../../lib/instanceKey';
import { findScenePlant } from '../../../../lib/plants';
import type { AssetIdentifier } from '../../../../types/asset';
import type { AssetDiagram } from '../../../../types/assetDiagram';
import { useNavigationState } from '../../../general/useNavigationState';
import type { SceneAssetKeys } from '../../three-d/view-models/useThreeDAssetListViewModel';
import { usePlantNames } from '../../usePlantNames';
import { useDiagramContext } from '../useDiagramContext';
import { usePlantDiagrams } from '../usePlantDiagrams';

export type PidCanvasTile = {
  key: string;
  file: AssetIdentifier;
  name: string;
  page: number;
};

type PidCanvasViewModelOptions = {
  sceneName: string | undefined;
  sceneAssets: SceneAssetKeys;
  selectedAsset: AssetIdentifier | undefined;
};

const NO_PLANTS: string[] = [];

export function usePidCanvasViewModel({
  sceneName,
  sceneAssets,
  selectedAsset,
}: PidCanvasViewModelOptions) {
  const { fileClient } = useDiagramContext();
  const findAssetInThreeD = useNavigationState((store) => store.actions.findAssetInThreeD);
  const plants = usePlantNames();
  const plantName = findScenePlant(sceneName, plants.data ?? NO_PLANTS);

  const diagrams = usePlantDiagrams({
    plantName,
    assetKeys: sceneAssets.assetKeys,
    isEnabled: !plants.isPending && !sceneAssets.isPending,
  });

  const tiles = (diagrams.data ?? []).flatMap(toTiles);
  const isLoading = plants.isPending || sceneAssets.isPending || diagrams.isPending;
  const selectedKey = selectedAsset ? getInstanceKey(selectedAsset) : undefined;

  function isSelectedAsset(asset: AssetIdentifier): boolean {
    return getInstanceKey(asset) === selectedKey;
  }

  function selectAsset(asset: AssetIdentifier): void {
    findAssetInThreeD(asset);
  }

  return {
    plantName,
    tiles,
    isLoading,
    error: diagrams.error,
    isRetrying: diagrams.isFetching,
    retry: diagrams.retry,
    isEmpty: !isLoading && !diagrams.error && tiles.length === 0,
    fileClient,
    isSelectedAsset,
    selectAsset,
  };
}

function toTiles(diagram: AssetDiagram): PidCanvasTile[] {
  const pages = diagram.pages.length > 0 ? diagram.pages : [DIAGRAM_FIRST_PAGE];

  return pages.map((page) => ({
    key: `${diagram.key}#${page}`,
    file: diagram.file,
    name: diagram.name,
    page,
  }));
}

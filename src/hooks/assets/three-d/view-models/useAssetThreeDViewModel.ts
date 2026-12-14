import { MODEL } from '../../../../config/model';
import { getPropertyValue } from '../../../../lib/assetProperties';
import { resolveSceneAsset } from '../../../../lib/twin/resolveSceneAsset';
import {
  chooseScene,
  findSceneHoverTarget,
  toNodeSelection,
} from '../../../../lib/twin/sceneRules';
import type { AssetInstanceDetails } from '../../../../types/asset';
import type { TwinSceneContext, TwinSceneModel } from '../../../../types/scene';
import { useNavigationState } from '../../../general/useNavigationState';
import { useTwinSceneContext } from '../useTwinSceneContext';
import { useTwinScenes } from '../useTwinScenes';

const NO_MODELS: TwinSceneModel[] = [];

export function useAssetThreeDViewModel(asset: AssetInstanceDetails) {
  const twinScene = useNavigationState((store) => store.navigationState.twinScene);
  const isGhosted = useNavigationState((store) => Boolean(store.navigationState.isTwinGhost));
  const { changeTwinScene, changeTwinGhost } = useNavigationState((store) => store.actions);

  const scenesState = useTwinScenes();
  const scenes = scenesState.data ?? [];
  const scene = chooseScene(scenes, twinScene);
  const sceneModels = scene?.models ?? NO_MODELS;

  const contextState = useTwinSceneContext(sceneModels);
  const context: TwinSceneContext = {
    assets: contextState.data?.assets ?? [],
    mappings: contextState.data?.mappings ?? [],
  };

  const assetName = getPropertyValue(asset, MODEL.properties.asset.name) ?? asset.externalId;
  const isLoading = scenesState.isPending || (sceneModels.length > 0 && contextState.isPending);
  const isContextReady = !isLoading && contextState.error === undefined && scene !== undefined;
  const sceneAsset = isContextReady
    ? resolveSceneAsset(context.assets, {
        space: asset.space,
        externalId: asset.externalId,
        name: assetName,
      })
    : undefined;

  function selectScene(key: string): void {
    if (key !== scene?.key) changeTwinScene(key);
  }

  function toggleGhost(): void {
    changeTwinGhost(!isGhosted);
  }

  return {
    assetName,
    scenes,
    scene,
    selectScene,
    isLoadingScenes: scenesState.isPending,
    scenesError: scenesState.error ?? undefined,
    retryScenes: scenesState.retry,
    isRetryingScenes: scenesState.isFetching,
    hasNoScenes: !scenesState.isPending && !scenesState.isError && scenes.length === 0,
    hasNoSceneModels: scene !== undefined && sceneModels.length === 0,
    isLoading,
    assetsError: contextState.error,
    retryAssets: contextState.retry,
    isRetryingAssets: contextState.isFetching,
    sceneAsset,
    selectedNode: toNodeSelection(sceneAsset),
    isNotInScene: isContextReady && sceneModels.length > 0 && sceneAsset === undefined,
    isGhosted,
    toggleGhost,
    resolveHover: (revisionId: number, treeIndex: number) =>
      findSceneHoverTarget(context, revisionId, treeIndex),
  };
}

export type AssetThreeDViewModel = ReturnType<typeof useAssetThreeDViewModel>;

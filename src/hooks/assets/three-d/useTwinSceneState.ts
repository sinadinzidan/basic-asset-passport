import { chooseScene, findSceneHoverTarget } from '../../../lib/twin/sceneRules';
import type { TwinScene, TwinSceneContext, TwinSceneModel } from '../../../types/scene';
import type { TwinHoverTarget } from '../../../types/twin';
import { useNavigationState } from '../../general/useNavigationState';

import { useTwinSceneContext } from './useTwinSceneContext';
import { useTwinScenes } from './useTwinScenes';

const NO_SCENES: TwinScene[] = [];
const NO_MODELS: TwinSceneModel[] = [];

export function useTwinSceneState() {
  const twinScene = useNavigationState((store) => store.navigationState.twinScene);
  const isGhosted = useNavigationState((store) => Boolean(store.navigationState.isTwinGhost));
  const { changeTwinScene, changeTwinGhost } = useNavigationState((store) => store.actions);
  const scenesState = useTwinScenes();
  const contextState = useTwinSceneContext(
    chooseScene(scenesState.data ?? NO_SCENES, twinScene)?.models ?? NO_MODELS,
  );

  const scenes = scenesState.data ?? NO_SCENES;
  const scene = chooseScene(scenes, twinScene);
  const sceneModels = scene?.models ?? NO_MODELS;
  const context: TwinSceneContext = {
    assets: contextState.data?.assets ?? [],
    mappings: contextState.data?.mappings ?? [],
  };

  function selectScene(key: string): void {
    if (key !== scene?.key) changeTwinScene(key);
  }

  function toggleGhost(): void {
    changeTwinGhost(!isGhosted);
  }

  function resolveHover(revisionId: number, treeIndex: number): TwinHoverTarget | undefined {
    return findSceneHoverTarget(context, { revisionId, treeIndex });
  }

  return {
    scenes,
    scene,
    sceneModels,
    context,
    isLoadingScenes: scenesState.isPending,
    hasScenesFailed: scenesState.isError,
    scenesError: scenesState.error ?? undefined,
    retryScenes: scenesState.retry,
    isRetryingScenes: scenesState.isFetching,
    isSceneListEmpty: !scenesState.isPending && !scenesState.isError && scenes.length === 0,
    isSceneModelListEmpty: scene !== undefined && sceneModels.length === 0,
    isLoadingAssets: scenesState.isPending || (sceneModels.length > 0 && contextState.isPending),
    hasAssetsFailed: contextState.isError,
    assetsError: contextState.error ?? undefined,
    retryAssets: contextState.retry,
    isRetryingAssets: contextState.isFetching,
    isGhosted,
    selectScene,
    toggleGhost,
    resolveHover,
  };
}

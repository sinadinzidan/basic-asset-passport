import { useEffect } from 'react';

import { MODEL } from '../../../../config/model';
import { getPropertyValue } from '../../../../lib/assetProperties';
import { resolveSceneAsset } from '../../../../lib/twin/resolveSceneAsset';
import {
  chooseScene,
  findSceneAsset,
  findSceneHoverTarget,
  findSelectedAsset,
  toNodeSelection,
} from '../../../../lib/twin/sceneRules';
import { formatNotInSceneMessage } from '../../../../lib/twin/twinMessage';
import { searchAssets } from '../../../../lib/twin/twinRules';
import type { TwinSceneAsset, TwinSceneContext, TwinSceneModel } from '../../../../types/scene';
import type { TwinPick } from '../../../../types/twin';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetDetails } from '../../useAssetDetails';
import { useTwinNode } from '../useTwinNode';
import { useTwinSceneContext } from '../useTwinSceneContext';
import { useTwinScenes } from '../useTwinScenes';

const NO_MODELS: TwinSceneModel[] = [];

export function useThreeDViewModel() {
  const twinScene = useNavigationState((store) => store.navigationState.twinScene);
  const twinRevisionId = useNavigationState((store) => store.navigationState.twinRevisionId);
  const twinNodeId = useNavigationState((store) => store.navigationState.twinNodeId);
  const twinAssetSearch = useNavigationState(
    (store) => store.navigationState.twinAssetSearch ?? '',
  );
  const isGhosted = useNavigationState((store) => Boolean(store.navigationState.isTwinGhost));
  const threeDAsset = useNavigationState((store) => store.navigationState.threeDAsset);
  const {
    changeTwinScene,
    changeTwinPick,
    changeTwinAssetSearch,
    changeTwinGhost,
    resolveThreeDAsset,
  } = useNavigationState((store) => store.actions);

  const scenesState = useTwinScenes();
  const scenes = scenesState.data ?? [];
  const scene = chooseScene(scenes, twinScene);
  const sceneModels = scene?.models ?? NO_MODELS;

  const contextState = useTwinSceneContext(sceneModels);
  const assets = contextState.data?.assets ?? [];
  const context: TwinSceneContext = { assets, mappings: contextState.data?.mappings ?? [] };

  const pickedAsset = findSelectedAsset(assets, twinRevisionId, twinNodeId);
  const pickedModel = sceneModels.find((model) => model.revisionId === pickedAsset?.revisionId);
  const nodeState = useTwinNode(pickedModel, pickedAsset?.nodeId);

  const assetSearchResult = searchAssets(assets, twinAssetSearch);

  const pendingDetails = useAssetDetails(threeDAsset);
  const isPendingAssetReady =
    threeDAsset !== undefined &&
    !pendingDetails.isPending &&
    !scenesState.isPending &&
    !scenesState.isError &&
    !contextState.isPending &&
    contextState.error === undefined;
  const pendingAssetName =
    getPropertyValue(pendingDetails.data, MODEL.properties.asset.name) ?? threeDAsset?.externalId;
  const pendingMatch =
    isPendingAssetReady && threeDAsset
      ? resolveSceneAsset(assets, { ...threeDAsset, name: pendingAssetName })
      : undefined;
  const matchedRevisionId = pendingMatch?.revisionId;
  const matchedNodeId = pendingMatch?.nodeId;

  function selectAsset(asset: TwinSceneAsset | undefined): void {
    changeTwinPick(asset ? { revisionId: asset.revisionId, nodeId: asset.nodeId } : null);
  }

  function selectNode(pick: TwinPick | undefined): void {
    selectAsset(
      pick === undefined ? undefined : findSceneAsset(context, pick.revisionId, pick.treeIndex),
    );
  }

  function selectScene(key: string): void {
    if (key !== scene?.key) changeTwinScene(key);
  }

  function toggleGhost(): void {
    changeTwinGhost(!isGhosted);
  }

  function dismissNotice(): void {
    resolveThreeDAsset(null);
  }

  useEffect(() => {
    if (matchedRevisionId !== undefined && matchedNodeId !== undefined) {
      resolveThreeDAsset({ revisionId: matchedRevisionId, nodeId: matchedNodeId });
    }
  }, [matchedRevisionId, matchedNodeId, resolveThreeDAsset]);

  return {
    scenes,
    isLoadingScenes: scenesState.isPending,
    scenesError: scenesState.error ?? undefined,
    retryScenes: scenesState.retry,
    isRetryingScenes: scenesState.isFetching,
    hasNoScenes: !scenesState.isPending && !scenesState.isError && scenes.length === 0,
    scene,
    selectScene,
    hasNoSceneModels: scene !== undefined && sceneModels.length === 0,
    pickedModel,

    isGhosted,
    toggleGhost,

    selectedNode: toNodeSelection(pickedAsset),
    selectNode,
    resolveHover: (revisionId: number, treeIndex: number) =>
      findSceneHoverTarget(context, revisionId, treeIndex),
    node: nodeState.data,

    assets,
    assetCount: assets.length,
    isLoadingAssets: scenesState.isPending || (sceneModels.length > 0 && contextState.isPending),
    assetsError: contextState.error,
    retryAssets: contextState.retry,
    isRetryingAssets: contextState.isFetching,
    assetSearch: twinAssetSearch,
    setAssetSearch: changeTwinAssetSearch,
    assetMatches: assetSearchResult.matches,
    assetMatchCount: assetSearchResult.total,
    selectAsset,
    pickedAsset,

    notice:
      isPendingAssetReady && !pendingMatch && pendingAssetName
        ? formatNotInSceneMessage(pendingAssetName)
        : undefined,
    dismissNotice,
  };
}

export type ThreeDViewModel = ReturnType<typeof useThreeDViewModel>;

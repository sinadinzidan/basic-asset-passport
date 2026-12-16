import { useEffect, useMemo } from 'react';

import { MODEL } from '../../../../config/model';
import { FindAssetStatus } from '../../../../enums/findAssetStatus';
import { TwinCanvas } from '../../../../enums/twinCanvas';
import { getPropertyValue } from '../../../../lib/assetProperties';
import { readSceneAssetLabels } from '../../../../lib/twin/readSceneAssetLabels';
import { resolveSceneAsset } from '../../../../lib/twin/resolveSceneAsset';
import {
  chooseScene,
  findSceneAsset,
  findSceneHoverTarget,
  findSelectedAsset,
  toNodeSelection,
} from '../../../../lib/twin/sceneRules';
import type { AssetIdentifier } from '../../../../types/asset';
import type { TwinSceneAsset, TwinSceneContext, TwinSceneModel } from '../../../../types/scene';
import type { TwinPick } from '../../../../types/twin';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetDetails } from '../../useAssetDetails';
import { usePassportAsset } from '../usePassportAsset';
import { useTwinSceneContext } from '../useTwinSceneContext';
import { useTwinScenes } from '../useTwinScenes';

const NO_MODELS: TwinSceneModel[] = [];

export function useThreeDViewModel() {
  const twinScene = useNavigationState((store) => store.navigationState.twinScene);
  const twinRevisionId = useNavigationState((store) => store.navigationState.twinRevisionId);
  const twinNodeId = useNavigationState((store) => store.navigationState.twinNodeId);
  const isGhosted = useNavigationState((store) => Boolean(store.navigationState.isTwinGhost));
  const threeDAsset = useNavigationState((store) => store.navigationState.threeDAsset);
  const isPidCanvas = useNavigationState(
    (store) => store.navigationState.twinCanvas === TwinCanvas.PID,
  );
  const {
    changeTwinScene,
    changeTwinPick,
    changeTwinGhost,
    resolveThreeDAsset,
    selectAsset: openAsset,
  } = useNavigationState((store) => store.actions);

  const scenesState = useTwinScenes();
  const scenes = scenesState.data ?? [];
  const scene = chooseScene(scenes, twinScene);
  const sceneModels = scene?.models ?? NO_MODELS;

  const contextState = useTwinSceneContext(sceneModels);
  const assets = contextState.data?.assets ?? [];
  const context: TwinSceneContext = { assets, mappings: contextState.data?.mappings ?? [] };

  const sceneAssetKeys = useMemo(
    () => [...new Set((contextState.data?.assets ?? []).map((asset) => asset.assetKey))],
    [contextState.data],
  );
  const sceneAssetLabels = useMemo(
    () => readSceneAssetLabels(contextState.data?.assets ?? []),
    [contextState.data],
  );
  const isLoadingAssets =
    scenesState.isPending || (sceneModels.length > 0 && contextState.isPending);

  const pickedAsset = findSelectedAsset(assets, twinRevisionId, twinNodeId);
  const pickedModel = sceneModels.find((model) => model.revisionId === pickedAsset?.revisionId);

  const pickedPassportAsset = usePassportAsset(pickedAsset);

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

  function closeFinding(): void {
    resolveThreeDAsset(null);
  }

  function openFindingAsset(): void {
    if (threeDAsset) openAsset(threeDAsset);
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
    isPidCanvas,

    selectedNode: toNodeSelection(pickedAsset),
    selectNode,
    resolveHover: (revisionId: number, treeIndex: number) =>
      findSceneHoverTarget(context, revisionId, treeIndex),

    assets,
    assetCount: assets.length,
    isLoadingAssets,
    sceneAssets: {
      sceneKey: scene?.key,
      assetKeys: sceneAssetKeys,
      labels: sceneAssetLabels,
      isPending: isLoadingAssets,
    },
    assetsError: contextState.error,
    retryAssets: contextState.retry,
    isRetryingAssets: contextState.isFetching,
    selectAsset,
    pickedAsset,
    selectedRegisterAsset: threeDAsset ?? pickedPassportAsset.data,

    finding: getFinding({
      asset: threeDAsset,
      name: pendingAssetName,
      isReady: isPendingAssetReady,
      isFound: pendingMatch !== undefined,
      hasFailed: scenesState.isError || contextState.error !== undefined,
    }),
    closeFinding,
    openFindingAsset,
  };
}

export type ThreeDViewModel = ReturnType<typeof useThreeDViewModel>;

type FindingState = {
  asset: AssetIdentifier | undefined;
  name: string | undefined;
  isReady: boolean;
  isFound: boolean;
  hasFailed: boolean;
};

function getFinding({ asset, name, isReady, isFound, hasFailed }: FindingState) {
  if (!asset || isFound || hasFailed) return undefined;

  return {
    asset,
    name: name ?? asset.externalId,
    status: isReady ? FindAssetStatus.NOT_FOUND : FindAssetStatus.FINDING,
  };
}

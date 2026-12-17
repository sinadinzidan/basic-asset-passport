import { useEffect } from 'react';

import { MODEL } from '../../../../config/model';
import { FindAssetStatus } from '../../../../enums/findAssetStatus';
import { getPropertyValue } from '../../../../lib/assetProperties';
import { readSceneAssetLabels } from '../../../../lib/twin/readSceneAssetLabels';
import { resolveSceneAsset } from '../../../../lib/twin/resolveSceneAsset';
import {
  findSceneAsset,
  findSelectedAsset,
  toNodeSelection,
} from '../../../../lib/twin/sceneRules';
import type { AssetIdentifier } from '../../../../types/asset';
import type { SceneAssetKeys, TwinSceneAsset } from '../../../../types/scene';
import type { TwinPick } from '../../../../types/twin';
import { useNavigationState } from '../../../general/useNavigationState';
import { useAssetDetails } from '../../useAssetDetails';
import { usePassportAsset } from '../usePassportAsset';
import { useTwinSceneState } from '../useTwinSceneState';

export function useThreeDViewModel() {
  const twinRevisionId = useNavigationState((store) => store.navigationState.twinRevisionId);
  const twinNodeId = useNavigationState((store) => store.navigationState.twinNodeId);
  const threeDAsset = useNavigationState((store) => store.navigationState.threeDAsset);
  const { changeTwinPick, resolveThreeDAsset, selectAsset } = useNavigationState(
    (store) => store.actions,
  );
  const sceneState = useTwinSceneState();
  const pickedPassportAsset = usePassportAsset(
    findSelectedAsset(sceneState.context.assets, {
      revisionId: twinRevisionId,
      nodeId: twinNodeId,
    }),
  );
  const pendingDetails = useAssetDetails(threeDAsset);

  const { context, sceneModels } = sceneState;
  const assets = context.assets;
  const pickedAsset = findSelectedAsset(assets, { revisionId: twinRevisionId, nodeId: twinNodeId });
  const pickedModel = sceneModels.find((model) => model.revisionId === pickedAsset?.revisionId);
  const sceneAssets: SceneAssetKeys = {
    sceneKey: sceneState.scene?.key,
    assetKeys: [...new Set(assets.map((asset) => asset.assetKey))],
    labels: readSceneAssetLabels(assets),
    isPending: sceneState.isLoadingAssets,
  };
  const hasSceneFailed = sceneState.hasScenesFailed || sceneState.hasAssetsFailed;
  const isPendingAssetReady =
    threeDAsset !== undefined &&
    !pendingDetails.isPending &&
    !sceneState.isLoadingAssets &&
    !hasSceneFailed;
  const pendingAssetName =
    getPropertyValue(pendingDetails.data, MODEL.properties.asset.name) ?? threeDAsset?.externalId;
  const pendingMatch =
    isPendingAssetReady && threeDAsset
      ? resolveSceneAsset(assets, { ...threeDAsset, name: pendingAssetName })
      : undefined;
  const matchedRevisionId = pendingMatch?.revisionId;
  const matchedNodeId = pendingMatch?.nodeId;
  const hasSceneView = sceneState.scene !== undefined && !sceneState.isSceneModelListEmpty;
  const finding = getFinding({
    asset: threeDAsset,
    name: pendingAssetName,
    isReady: isPendingAssetReady,
    isFound: pendingMatch !== undefined,
    hasFailed: hasSceneFailed,
  });

  function pickAsset(asset: TwinSceneAsset | undefined): void {
    changeTwinPick(asset ? { revisionId: asset.revisionId, nodeId: asset.nodeId } : null);
  }

  function pickNode(pick: TwinPick | undefined): void {
    pickAsset(pick === undefined ? undefined : findSceneAsset(context, pick));
  }

  function closeCallout(): void {
    if (pickedAsset) pickAsset(undefined);
  }

  function closeFinding(): void {
    resolveThreeDAsset(null);
  }

  function openFindingAsset(): void {
    if (threeDAsset) selectAsset(threeDAsset);
  }

  useEffect(() => {
    if (matchedRevisionId !== undefined && matchedNodeId !== undefined) {
      resolveThreeDAsset({ revisionId: matchedRevisionId, nodeId: matchedNodeId });
    }
  }, [matchedRevisionId, matchedNodeId, resolveThreeDAsset]);

  return {
    scenes: sceneState.scenes,
    isLoadingScenes: sceneState.isLoadingScenes,
    scenesError: sceneState.scenesError,
    retryScenes: sceneState.retryScenes,
    isRetryingScenes: sceneState.isRetryingScenes,
    isSceneListEmpty: sceneState.isSceneListEmpty,
    scene: sceneState.scene,
    selectScene: sceneState.selectScene,
    isSceneModelListEmpty: sceneState.isSceneModelListEmpty,
    hasSceneView,
    pickedModel,
    isGhosted: sceneState.isGhosted,
    toggleGhost: sceneState.toggleGhost,
    selectedNode: toNodeSelection(pickedAsset),
    pickNode,
    resolveHover: sceneState.resolveHover,
    assets,
    assetCount: assets.length,
    isLoadingAssets: sceneState.isLoadingAssets,
    sceneAssets,
    assetsError: sceneState.assetsError,
    retryAssets: sceneState.retryAssets,
    isRetryingAssets: sceneState.isRetryingAssets,
    pickAsset,
    pickedAsset,
    closeCallout,
    selectedRegisterAsset: threeDAsset ?? pickedPassportAsset.data,
    finding,
    isFindCardShownAbove: finding !== undefined && !hasSceneView,
    closeFinding,
    openFindingAsset,
  };
}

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

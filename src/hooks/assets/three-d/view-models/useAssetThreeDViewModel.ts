import { MODEL } from '../../../../config/model';
import { getPropertyValue } from '../../../../lib/assetProperties';
import { resolveSceneAsset } from '../../../../lib/twin/resolveSceneAsset';
import { toNodeSelection } from '../../../../lib/twin/sceneRules';
import { useAssetDetails } from '../../useAssetDetails';
import { useSelectedAsset } from '../../useSelectedAsset';
import { useTwinSceneState } from '../useTwinSceneState';

export function useAssetThreeDViewModel() {
  const assetIdentifier = useSelectedAsset();
  const details = useAssetDetails(assetIdentifier);
  const sceneState = useTwinSceneState();

  const assetName =
    getPropertyValue(details.data, MODEL.properties.asset.name) ?? assetIdentifier.externalId;
  const isContextReady =
    details.data !== undefined &&
    !sceneState.isLoadingAssets &&
    !sceneState.hasAssetsFailed &&
    sceneState.scene !== undefined;
  const sceneAsset = isContextReady
    ? resolveSceneAsset(sceneState.context.assets, {
        space: assetIdentifier.space,
        externalId: assetIdentifier.externalId,
        name: assetName,
      })
    : undefined;

  return {
    assetName,
    scenes: sceneState.scenes,
    scene: sceneState.scene,
    selectScene: sceneState.selectScene,
    isLoadingScenes: sceneState.isLoadingScenes,
    scenesError: sceneState.scenesError,
    retryScenes: sceneState.retryScenes,
    isRetryingScenes: sceneState.isRetryingScenes,
    isSceneListEmpty: sceneState.isSceneListEmpty,
    isSceneModelListEmpty: sceneState.isSceneModelListEmpty,
    isLoading: sceneState.isLoadingAssets,
    assetsError: sceneState.assetsError,
    retryAssets: sceneState.retryAssets,
    isRetryingAssets: sceneState.isRetryingAssets,
    sceneAsset,
    selectedNode: toNodeSelection(sceneAsset),
    isOutsideScene: isContextReady && sceneState.sceneModels.length > 0 && sceneAsset === undefined,
    isGhosted: sceneState.isGhosted,
    toggleGhost: sceneState.toggleGhost,
    resolveHover: sceneState.resolveHover,
  };
}

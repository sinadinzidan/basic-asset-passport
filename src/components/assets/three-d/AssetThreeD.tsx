import {
  ASSETS_FAILED_TITLE,
  CONNECTION_HINT,
  LOADING_SCENES_MESSAGE,
  NO_SCENE_MODELS_DESCRIPTION,
  NO_SCENE_MODELS_TITLE,
  NO_SCENES_DESCRIPTION,
  NO_SCENES_TITLE,
  SCENES_ERROR_TITLE,
} from '../../../constants/threeD';
import { useAssetThreeDViewModel } from '../../../hooks/assets/three-d/view-models/useAssetThreeDViewModel';
import { getErrorReason } from '../../../lib/errorReason';
import {
  formatAssetInSceneMessage,
  formatAssetNotInSceneMessage,
} from '../../../lib/twin/twinMessage';
import type { AssetInstanceDetails } from '../../../types/asset';
import { EmptyStateMessage } from '../../general/EmptyStateMessage';
import { LoadingNotice } from '../../general/LoadingNotice';
import { RetryAlert } from '../../general/RetryAlert';

import { TwinScenePicker } from './TwinScenePicker';
import { TwinViewport } from './TwinViewport';

type AssetThreeDProps = {
  asset: AssetInstanceDetails;
};

function ignorePick(): void {}

export function AssetThreeD({ asset }: AssetThreeDProps) {
  const viewModel = useAssetThreeDViewModel(asset);
  const { scene, sceneAsset } = viewModel;

  if (viewModel.scenesError) {
    return (
      <RetryAlert
        title={SCENES_ERROR_TITLE}
        description={CONNECTION_HINT}
        reason={getErrorReason(viewModel.scenesError)}
        isRetrying={viewModel.isRetryingScenes}
        onRetry={viewModel.retryScenes}
      />
    );
  }

  if (viewModel.isLoadingScenes) return <LoadingNotice message={LOADING_SCENES_MESSAGE} />;

  if (viewModel.hasNoScenes) {
    return <EmptyStateMessage title={NO_SCENES_TITLE} description={NO_SCENES_DESCRIPTION} />;
  }

  return (
    <article className="data-card flex flex-col">
      <header className="data-card__header">
        <p className="min-w-0 truncate text-sm text-muted-foreground">
          {scene && sceneAsset ? formatAssetInSceneMessage(sceneAsset.name, scene.name) : null}
          {scene && viewModel.isNotInScene
            ? formatAssetNotInSceneMessage(viewModel.assetName, scene.name)
            : null}
        </p>
        <TwinScenePicker
          scenes={viewModel.scenes}
          selectedSceneKey={scene?.key}
          onSelect={viewModel.selectScene}
        />
      </header>
      {viewModel.assetsError ? (
        <div className="p-4">
          <RetryAlert
            title={ASSETS_FAILED_TITLE}
            description={CONNECTION_HINT}
            reason={getErrorReason(viewModel.assetsError)}
            isRetrying={viewModel.isRetryingAssets}
            onRetry={viewModel.retryAssets}
          />
        </div>
      ) : null}
      {viewModel.hasNoSceneModels ? (
        <div className="p-4">
          <EmptyStateMessage
            title={NO_SCENE_MODELS_TITLE}
            description={NO_SCENE_MODELS_DESCRIPTION}
          />
        </div>
      ) : null}
      {scene && !viewModel.hasNoSceneModels ? (
        <div className="h-[560px]">
          <TwinViewport
            scene={scene}
            selectedNode={viewModel.selectedNode}
            isGhosted={viewModel.isGhosted}
            onToggleGhost={viewModel.toggleGhost}
            onPick={ignorePick}
            resolveHover={viewModel.resolveHover}
          />
        </div>
      ) : null}
    </article>
  );
}

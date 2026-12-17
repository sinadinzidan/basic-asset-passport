import type { KeyboardEvent } from 'react';

import { ASSET_REGISTER_KICKER, ASSET_REGISTER_TITLE } from '../../../constants/assets';
import { ESCAPE_KEY } from '../../../constants/keyboard';
import {
  ASSETS_FAILED_TITLE,
  CONNECTION_HINT,
  CRITICALITY_PINS_FAILED_DESCRIPTION,
  CRITICALITY_PINS_FAILED_TITLE,
  NO_SCENE_MODELS_DESCRIPTION,
  NO_SCENE_MODELS_TITLE,
  NO_SCENES_DESCRIPTION,
  NO_SCENES_TITLE,
  SCENES_ERROR_TITLE,
  THREE_D_PAGE_DESCRIPTION,
  LOADING_SCENES_MESSAGE,
} from '../../../constants/threeD';
import { HudShape } from '../../../enums/hudShape';
import { useThreeDViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDViewModel';
import { getErrorReason } from '../../../lib/errorReason';
import { formatSceneSummaryMessage } from '../../../lib/twin/twinMessage';
import {
  EmptyStateMessage,
  HudPanel,
  LoadingNotice,
  PageHeader,
  PageShell,
  RetryAlert,
} from '../../general';
import { AssetsViewSwitch } from '../AssetsViewSwitch';

import { ThreeDAssetList } from './ThreeDAssetList';
import { ThreeDFindAssetCard } from './ThreeDFindAssetCard';
import { TwinAssetCallout } from './TwinAssetCallout';
import { TwinScenePicker } from './TwinScenePicker';
import { TwinViewport } from './TwinViewport';

export function ThreeDView() {
  const viewModel = useThreeDViewModel();

  const { scene, pickedAsset, finding } = viewModel;
  const findCard = finding ? (
    <ThreeDFindAssetCard
      asset={finding.asset}
      name={finding.name}
      status={finding.status}
      onOpenAsset={viewModel.openFindingAsset}
      onClose={viewModel.closeFinding}
    />
  ) : undefined;

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const isInsideViewer =
      event.target instanceof Node && event.currentTarget.contains(event.target);

    if (event.key === ESCAPE_KEY && isInsideViewer) viewModel.closeCallout();
  }

  return (
    <PageShell>
      <PageHeader
        title={ASSET_REGISTER_TITLE}
        kicker={ASSET_REGISTER_KICKER}
        description={THREE_D_PAGE_DESCRIPTION}
        badges={
          <>
            <TwinScenePicker
              scenes={viewModel.scenes}
              selectedSceneKey={scene?.key}
              onSelect={viewModel.selectScene}
              isLoading={viewModel.isLoadingScenes}
              hasError={viewModel.scenesError !== undefined}
            />
            <AssetsViewSwitch />
          </>
        }
      />

      {viewModel.isFindCardShownAbove ? findCard : null}

      {viewModel.isLoadingScenes ? <LoadingNotice message={LOADING_SCENES_MESSAGE} /> : null}

      {viewModel.scenesError ? (
        <RetryAlert
          title={SCENES_ERROR_TITLE}
          description={CONNECTION_HINT}
          reason={getErrorReason(viewModel.scenesError)}
          isRetrying={viewModel.isRetryingScenes}
          onRetry={viewModel.retryScenes}
        />
      ) : null}

      {viewModel.isSceneListEmpty ? (
        <EmptyStateMessage title={NO_SCENES_TITLE} description={NO_SCENES_DESCRIPTION} />
      ) : null}

      {viewModel.isSceneModelListEmpty ? (
        <EmptyStateMessage
          title={NO_SCENE_MODELS_TITLE}
          description={NO_SCENE_MODELS_DESCRIPTION}
        />
      ) : null}

      {viewModel.assetsError ? (
        <RetryAlert
          title={ASSETS_FAILED_TITLE}
          description={CONNECTION_HINT}
          reason={getErrorReason(viewModel.assetsError)}
          isRetrying={viewModel.isRetryingAssets}
          onRetry={viewModel.retryAssets}
        />
      ) : null}

      {scene && viewModel.hasSceneView ? (
        <div className="grid min-h-[560px] gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <HudPanel shape={HudShape.SCREEN} className="min-w-0" bodyClassName="hud-flush">
            <div className="flex h-full max-h-[70vh] min-h-0 flex-col">
              <ThreeDAssetList
                selectedAsset={viewModel.selectedRegisterAsset}
                sceneName={scene?.name}
                sceneAssets={viewModel.sceneAssets}
              />
            </div>
          </HudPanel>
          <HudPanel shape={HudShape.SCREEN} className="min-w-0" bodyClassName="hud-flush">
            <div className="flex h-full min-h-0 flex-col">
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-default px-5 py-4">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-semibold">{scene.name}</h2>
                  <p className="text-sm text-muted-foreground">
                    {formatSceneSummaryMessage(scene.models.length, viewModel.assetCount)}
                  </p>
                </div>
              </div>
              <div role="presentation" className="min-h-0 w-full flex-1" onKeyDown={handleKeyDown}>
                <TwinViewport
                  scene={scene}
                  selectedNode={viewModel.selectedNode}
                  isGhosted={viewModel.isGhosted}
                  onToggleGhost={viewModel.toggleGhost}
                  onPick={viewModel.pickNode}
                  resolveHover={viewModel.resolveHover}
                  overlay={findCard}
                  criticality={{
                    pins: viewModel.criticalityPins,
                    isShown: viewModel.isCriticalityShown,
                    onToggle: viewModel.toggleCriticality,
                    onPick: viewModel.pickCriticalityPin,
                  }}
                  notice={
                    viewModel.criticalityError ? (
                      <RetryAlert
                        title={CRITICALITY_PINS_FAILED_TITLE}
                        description={CRITICALITY_PINS_FAILED_DESCRIPTION}
                        reason={getErrorReason(viewModel.criticalityError)}
                        isRetrying={viewModel.isRetryingCriticality}
                        onRetry={viewModel.retryCriticality}
                      />
                    ) : undefined
                  }
                  callout={
                    pickedAsset ? (
                      <TwinAssetCallout asset={pickedAsset} onClose={viewModel.closeCallout} />
                    ) : undefined
                  }
                />
              </div>
            </div>
          </HudPanel>
        </div>
      ) : null}
    </PageShell>
  );
}

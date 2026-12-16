import type { KeyboardEvent } from 'react';

import { ASSET_REGISTER_KICKER, ASSET_REGISTER_TITLE } from '../../../constants/assets';
import { ESCAPE_KEY } from '../../../constants/keyboard';
import {
  ASSETS_FAILED_TITLE,
  CONNECTION_HINT,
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
import { EmptyStateMessage } from '../../general/EmptyStateMessage';
import { HudPanel } from '../../general/HudPanel';
import { LoadingNotice } from '../../general/LoadingNotice';
import { PageHeader } from '../../general/PageHeader';
import { PageShell } from '../../general/PageShell';
import { RetryAlert } from '../../general/RetryAlert';
import { AssetsViewSwitch } from '../AssetsViewSwitch';
import { PidCanvas } from '../diagrams/PidCanvas';

import { ThreeDAssetList } from './ThreeDAssetList';
import { ThreeDFindAssetCard } from './ThreeDFindAssetCard';
import { TwinAssetCallout } from './TwinAssetCallout';
import { TwinCanvasSwitch } from './TwinCanvasSwitch';
import { TwinScenePicker } from './TwinScenePicker';
import { TwinViewport } from './TwinViewport';

export function ThreeDView() {
  const viewModel = useThreeDViewModel();
  const { scene, pickedAsset, finding } = viewModel;
  const hasSceneView = scene !== undefined && !viewModel.hasNoSceneModels;
  const findCard = finding ? (
    <ThreeDFindAssetCard
      asset={finding.asset}
      name={finding.name}
      status={finding.status}
      onOpenAsset={viewModel.openFindingAsset}
      onClose={viewModel.closeFinding}
    />
  ) : undefined;

  function handleCloseCallout(): void {
    viewModel.selectAsset(undefined);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLDivElement>): void {
    const isInsideViewer =
      event.target instanceof Node && event.currentTarget.contains(event.target);

    if (event.key === ESCAPE_KEY && pickedAsset && isInsideViewer) viewModel.selectAsset(undefined);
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

      {findCard && !hasSceneView ? findCard : null}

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

      {viewModel.hasNoScenes ? (
        <EmptyStateMessage title={NO_SCENES_TITLE} description={NO_SCENES_DESCRIPTION} />
      ) : null}

      {viewModel.hasNoSceneModels ? (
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

      {scene && hasSceneView ? (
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
                <TwinCanvasSwitch />
              </div>
              {viewModel.isPidCanvas ? (
                <div className="min-h-0 w-full flex-1">
                  <PidCanvas
                    sceneName={scene.name}
                    sceneAssets={viewModel.sceneAssets}
                    selectedAsset={viewModel.selectedRegisterAsset}
                  />
                </div>
              ) : null}
              <div
                role="presentation"
                hidden={viewModel.isPidCanvas}
                className="min-h-0 w-full flex-1"
                onKeyDown={handleKeyDown}
              >
                <TwinViewport
                  scene={scene}
                  selectedNode={viewModel.selectedNode}
                  isGhosted={viewModel.isGhosted}
                  onToggleGhost={viewModel.toggleGhost}
                  onPick={viewModel.selectNode}
                  resolveHover={viewModel.resolveHover}
                  overlay={findCard}
                  callout={
                    pickedAsset ? (
                      <TwinAssetCallout asset={pickedAsset} onClose={handleCloseCallout} />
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

import type { KeyboardEvent } from 'react';

import { ASSET_REGISTER_KICKER, ASSET_REGISTER_TITLE } from '../../../constants/assets';
import { ESCAPE_KEY } from '../../../constants/keyboard';
import {
  CONNECTION_HINT,
  DISMISS_NOTICE_LABEL,
  NO_SCENE_MODELS_DESCRIPTION,
  NO_SCENE_MODELS_TITLE,
  NO_SCENES_DESCRIPTION,
  NO_SCENES_TITLE,
  SCENES_ERROR_TITLE,
  THREE_D_PAGE_DESCRIPTION,
  LOADING_SCENES_MESSAGE,
} from '../../../constants/threeD';
import { AppAlertVariant } from '../../../enums/appAlertVariant';
import { HudShape } from '../../../enums/hudShape';
import { useThreeDViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDViewModel';
import { getErrorReason } from '../../../lib/errorReason';
import { formatSceneSummaryMessage } from '../../../lib/twin/twinMessage';
import type { TwinSceneAsset } from '../../../types/scene';
import { AppAlert } from '../../general/AppAlert';
import { EmptyStateMessage } from '../../general/EmptyStateMessage';
import { GeneralButton } from '../../general/GeneralButton';
import { HudPanel } from '../../general/HudPanel';
import { LoadingNotice } from '../../general/LoadingNotice';
import { PageHeader } from '../../general/PageHeader';
import { PageShell } from '../../general/PageShell';
import { RetryAlert } from '../../general/RetryAlert';
import { AssetsViewSwitch } from '../AssetsViewSwitch';

import { TwinAssetCallout } from './TwinAssetCallout';
import { TwinAssetSearch } from './TwinAssetSearch';
import { TwinScenePicker } from './TwinScenePicker';
import { TwinViewport } from './TwinViewport';

function getSceneAssetKey(asset: TwinSceneAsset): string {
  return `${asset.revisionId}:${asset.assetKey}`;
}

export function ThreeDView() {
  const viewModel = useThreeDViewModel();
  const { scene, pickedAsset } = viewModel;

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

      {viewModel.notice ? (
        <AppAlert
          variant={AppAlertVariant.INFO}
          action={
            <GeneralButton variant="secondary" onClick={viewModel.dismissNotice}>
              {DISMISS_NOTICE_LABEL}
            </GeneralButton>
          }
        >
          <p>{viewModel.notice}</p>
        </AppAlert>
      ) : null}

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

      {scene && !viewModel.hasNoSceneModels ? (
        <div className="grid min-h-[560px] gap-4 lg:grid-cols-[22rem_minmax(0,1fr)]">
          <HudPanel shape={HudShape.SCREEN} className="min-w-0" bodyClassName="hud-flush">
            <div className="flex h-full max-h-[70vh] min-h-0 flex-col">
              <TwinAssetSearch
                search={viewModel.assetSearch}
                onSearch={viewModel.setAssetSearch}
                matches={viewModel.assetMatches}
                matchCount={viewModel.assetMatchCount}
                assetCount={viewModel.assetCount}
                getKey={getSceneAssetKey}
                selectedAssetKey={pickedAsset ? getSceneAssetKey(pickedAsset) : undefined}
                onSelect={viewModel.selectAsset}
                isLoading={viewModel.isLoadingAssets}
                error={viewModel.assetsError}
                onRetry={viewModel.retryAssets}
                isRetrying={viewModel.isRetryingAssets}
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
                  onPick={viewModel.selectNode}
                  resolveHover={viewModel.resolveHover}
                  callout={
                    pickedAsset ? (
                      <TwinAssetCallout
                        asset={pickedAsset}
                        node={viewModel.node}
                        onClose={() => viewModel.selectAsset(undefined)}
                      />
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

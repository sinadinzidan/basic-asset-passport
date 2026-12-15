import { IconCube, IconSchema, IconX } from '@tabler/icons-react';
import { lazy, Suspense } from 'react';

import {
  ASSET_DETAILS_ERROR_DESCRIPTION,
  ASSET_DETAILS_ERROR_TITLE,
} from '../../../constants/assets';
import { SHOW_IN_DIAGRAM_LABEL } from '../../../constants/diagrams';
import { RETRY_LABEL } from '../../../constants/labels';
import {
  CALLOUT_DETAILS_LABEL,
  CALLOUT_DETAILS_LOADING_MESSAGE,
  CALLOUT_LOOKUP_ERROR_MESSAGE,
  CALLOUT_LOOKUP_LOADING_MESSAGE,
  CALLOUT_NOT_IN_REGISTER_MESSAGE,
  CLOSE_CALLOUT_LABEL,
  SEE_MORE_DETAILS_LABEL,
} from '../../../constants/threeD';
import { LoadingNoticeVariant } from '../../../enums/loadingNoticeVariant';
import { useThreeDDiagramViewModel } from '../../../hooks/assets/diagrams/view-models/useThreeDDiagramViewModel';
import { useThreeDCalloutViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDCalloutViewModel';
import { getStatusTone } from '../../../lib/assetStatus';
import type { TwinSceneAsset } from '../../../types/scene';
import {
  GeneralButton,
  IconActionButton,
  LoadingNotice,
  PropertyGrid,
  RetryAlert,
  StatusPill,
} from '../../general';
import { CreateCalloutCaseAction } from '../cases/CreateCalloutCaseAction';
import { CreateCaseAction } from '../cases/CreateCaseAction';
import { CriticalityPill } from '../CriticalityPill';

import { TwinCalloutSeries } from './TwinCalloutSeries';

const TimeseriesChartDialog = lazy(() =>
  import('../timeseries/TimeseriesChartDialog').then((module) => ({
    default: module.TimeseriesChartDialog,
  })),
);

const AssetDiagramDialog = lazy(() =>
  import('../diagrams/AssetDiagramDialog').then((module) => ({
    default: module.AssetDiagramDialog,
  })),
);

type TwinAssetCalloutProps = {
  asset: TwinSceneAsset;
  onClose?: () => void;
};

export function TwinAssetCallout({ asset, onClose }: TwinAssetCalloutProps) {
  const {
    title,
    subtitle,
    status,
    criticality,
    facts,
    isLoadingDetails,
    hasDetailsFailed,
    detailsReason,
    isRetryingDetails,
    retryDetails,
    isLookingUp,
    hasLookupFailed,
    lookupReason,
    retryLookup,
    canOpenDetails,
    openDetails,
    items,
    hasMoreSeries,
    canShowSeries,
    isLoadingSeries,
    hasSeriesFailed,
    retrySeries,
    openChart,
    chart,
    chartSeries,
    caseSeries,
    caseAsset,
  } = useThreeDCalloutViewModel(asset);
  const diagram = useThreeDDiagramViewModel(asset, caseAsset);

  return (
    <div
      role="group"
      aria-label={`CDF asset ${asset.name}`}
      className="pointer-events-none flex max-h-(--callout-max-height) w-[22rem] flex-col"
    >
      <article className="data-card data-card--solid flex min-h-0 flex-col">
        <header className="data-card__header twin-callout__header shrink-0">
          <div className="flex w-full min-w-0 items-start justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span aria-hidden className="icon-chip size-9">
                <IconCube className="size-5" />
              </span>
              <div className="flex min-w-0 flex-col">
                <h3 className="font-display line-clamp-2 min-w-0 break-words text-base font-semibold tracking-wide">
                  {title}
                </h3>
                <p className="truncate text-sm text-muted-foreground" title={subtitle}>
                  {subtitle}
                </p>
              </div>
            </div>
            {onClose ? (
              <IconActionButton
                label={CLOSE_CALLOUT_LABEL}
                icon={<IconX aria-hidden className="size-4" />}
                onClick={onClose}
                className="pointer-events-auto shrink-0"
              />
            ) : null}
          </div>
        </header>
        <div
          role="region"
          aria-label={CALLOUT_DETAILS_LABEL}
          tabIndex={0}
          className="pointer-events-auto min-h-0 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          {isLoadingDetails ? (
            <div className="px-4 py-3">
              <LoadingNotice
                message={CALLOUT_DETAILS_LOADING_MESSAGE}
                variant={LoadingNoticeVariant.CARD}
              />
            </div>
          ) : null}
          {hasDetailsFailed ? (
            <div className="px-4 py-3">
              <RetryAlert
                title={ASSET_DETAILS_ERROR_TITLE}
                description={ASSET_DETAILS_ERROR_DESCRIPTION}
                reason={detailsReason}
                isRetrying={isRetryingDetails}
                onRetry={retryDetails}
              />
            </div>
          ) : null}
          {status || criticality ? (
            <div className="flex flex-wrap items-center gap-2 px-4 py-3">
              {status ? <StatusPill status={status} tone={getStatusTone(status)} /> : null}
              {criticality ? <CriticalityPill criticality={criticality} /> : null}
            </div>
          ) : null}
          {facts.length > 0 && !isLoadingDetails && !hasDetailsFailed ? (
            <PropertyGrid properties={facts} isCompact />
          ) : null}
          {canShowSeries ? (
            <TwinCalloutSeries
              items={items}
              hasMore={hasMoreSeries}
              isLoading={isLoadingSeries}
              hasFailed={hasSeriesFailed}
              onRetry={retrySeries}
              onOpenChart={openChart}
            />
          ) : null}
        </div>
        <footer className="pointer-events-auto flex shrink-0 flex-col gap-2 border-t border-default px-4 py-3">
          {isLookingUp ? (
            <p role="status" className="text-sm text-muted-foreground">
              {CALLOUT_LOOKUP_LOADING_MESSAGE}
            </p>
          ) : null}
          {hasLookupFailed ? (
            <div className="flex items-center justify-between gap-2 text-sm text-critical-foreground-strong">
              <p className="min-w-0">
                {CALLOUT_LOOKUP_ERROR_MESSAGE}
                {lookupReason ? <span className="block break-words">{lookupReason}</span> : null}
              </p>
              <GeneralButton type="button" variant="outline" size="sm" onClick={retryLookup}>
                {RETRY_LABEL}
              </GeneralButton>
            </div>
          ) : null}
          {!isLookingUp && !hasLookupFailed && !canOpenDetails ? (
            <p className="text-sm text-muted-foreground">{CALLOUT_NOT_IN_REGISTER_MESSAGE}</p>
          ) : null}
          <div className="grid grid-cols-2 gap-2">
            <GeneralButton
              type="button"
              variant="outline"
              disabled={!diagram.canShow}
              aria-busy={diagram.isLookingUp}
              title={diagram.hint}
              onClick={diagram.open}
              className={caseAsset ? 'w-full' : 'col-span-2 w-full'}
            >
              <IconSchema aria-hidden className="size-4" />
              {SHOW_IN_DIAGRAM_LABEL}
            </GeneralButton>
            {caseAsset ? (
              <CreateCalloutCaseAction
                assetIdentifier={caseAsset}
                series={caseSeries}
                className="w-full"
              />
            ) : null}
            <GeneralButton
              type="button"
              disabled={!canOpenDetails}
              onClick={openDetails}
              className="col-span-2 w-full"
            >
              {SEE_MORE_DETAILS_LABEL}
            </GeneralButton>
          </div>
        </footer>
      </article>
      {chart.isOpen ? (
        <Suspense fallback={null}>
          <TimeseriesChartDialog
            source={chart.source}
            configuration={chart.configuration}
            nowMs={chart.nowMs}
            exportName={chart.exportName}
            onConfigurationChange={chart.setConfiguration}
            onClose={chart.close}
            extraActions={
              caseAsset && chart.configuration ? (
                <CreateCaseAction
                  assetIdentifier={caseAsset}
                  series={chartSeries}
                  configuration={chart.configuration}
                  nowMs={chart.nowMs}
                />
              ) : undefined
            }
          />
        </Suspense>
      ) : null}
      {diagram.isOpen ? (
        <Suspense fallback={null}>
          <AssetDiagramDialog
            assetName={title}
            diagrams={diagram.diagrams}
            activeKey={diagram.activeKey}
            title={diagram.title}
            page={diagram.page}
            drawing={diagram.drawing}
            isLoadingDrawing={diagram.isLoadingDrawing}
            drawingError={diagram.drawingError}
            fileClient={diagram.fileClient}
            isSelectedAsset={diagram.isSelectedAsset}
            onRetry={diagram.retryDrawing}
            onDiagramChange={diagram.changeDiagram}
            onPageChange={diagram.changePage}
            onOpenAsset={diagram.openAsset}
            onClose={diagram.close}
          />
        </Suspense>
      ) : null}
    </div>
  );
}

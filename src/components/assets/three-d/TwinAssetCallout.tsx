import { IconCube, IconX } from '@tabler/icons-react';
import { lazy, Suspense } from 'react';

import {
  ASSET_DETAILS_ERROR_DESCRIPTION,
  ASSET_DETAILS_ERROR_TITLE,
} from '../../../constants/assets';
import {
  CALLOUT_DETAILS_LABEL,
  CALLOUT_DETAILS_LOADING_MESSAGE,
  CLOSE_CALLOUT_LABEL,
} from '../../../constants/threeD';
import { LoadingNoticeVariant } from '../../../enums/loadingNoticeVariant';
import { useThreeDCalloutViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDCalloutViewModel';
import { getStatusTone } from '../../../lib/assetStatus';
import type { TwinSceneAsset } from '../../../types/scene';
import {
  IconActionButton,
  LoadingNotice,
  PropertyGrid,
  RetryAlert,
  StatusPill,
} from '../../general';
import { CreateCaseAction } from '../cases';
import { CriticalityPill } from '../CriticalityPill';

import { TwinCalloutActions } from './TwinCalloutActions';
import { TwinCalloutSeries } from './TwinCalloutSeries';

const TimeseriesChartDialog = lazy(() =>
  import('../timeseries/TimeseriesChartDialog').then((module) => ({
    default: module.TimeseriesChartDialog,
  })),
);

type TwinAssetCalloutProps = {
  asset: TwinSceneAsset;
  onClose?: () => void;
};

export function TwinAssetCallout({ asset, onClose }: TwinAssetCalloutProps) {
  const callout = useThreeDCalloutViewModel(asset);

  const {
    title,
    subtitle,
    status,
    criticality,
    facts,
    isFactListShown,
    isLoadingDetails,
    hasDetailsFailed,
    detailsReason,
    isRetryingDetails,
    retryDetails,
    items,
    hasMoreSeries,
    canShowSeries,
    isLoadingSeries,
    isSeriesListEmpty,
    hasSeriesFailed,
    seriesReason,
    isRetryingSeries,
    retrySeries,
    openChart,
    chart,
    chartSeries,
    caseAsset,
  } = callout;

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
          {isFactListShown ? <PropertyGrid properties={facts} isCompact /> : null}
          {canShowSeries ? (
            <TwinCalloutSeries
              items={items}
              hasMore={hasMoreSeries}
              isLoading={isLoadingSeries}
              isEmpty={isSeriesListEmpty}
              hasFailed={hasSeriesFailed}
              reason={seriesReason}
              isRetrying={isRetryingSeries}
              onRetry={retrySeries}
              onOpenChart={openChart}
            />
          ) : null}
        </div>
        <TwinCalloutActions callout={callout} />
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
    </div>
  );
}

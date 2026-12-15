import { IconCube, IconSchema, IconX } from '@tabler/icons-react';
import { lazy, Suspense } from 'react';

import { SHOW_IN_DIAGRAM_LABEL } from '../../../constants/diagrams';
import { RETRY_LABEL } from '../../../constants/labels';
import {
  CALLOUT_ASSET_ID_LABEL,
  CALLOUT_DETAILS_LABEL,
  CALLOUT_FALLBACK_DESCRIPTION,
  CALLOUT_LOOKUP_ERROR_MESSAGE,
  CALLOUT_LOOKUP_LOADING_MESSAGE,
  CALLOUT_MAPPED_PARTS_LABEL,
  CALLOUT_NOT_IN_REGISTER_MESSAGE,
  CALLOUT_NO_SIZE,
  CALLOUT_SIZE_LABEL,
  CLOSE_CALLOUT_LABEL,
  SEE_MORE_DETAILS_LABEL,
  TWIN,
} from '../../../constants/threeD';
import { useThreeDDiagramViewModel } from '../../../hooks/assets/diagrams/view-models/useThreeDDiagramViewModel';
import { useThreeDCalloutViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDCalloutViewModel';
import { formatMoreFieldsMessage } from '../../../lib/twin/twinMessage';
import { cdfBoxSize, formatDimensions } from '../../../lib/twin/twinRules';
import type { TwinSceneAsset } from '../../../types/scene';
import type { TwinNodeDetails } from '../../../types/twin';
import { GeneralButton } from '../../general/GeneralButton';
import { IconActionButton } from '../../general/IconActionButton';
import { CreateCalloutCaseAction } from '../cases/CreateCalloutCaseAction';
import { CreateCaseAction } from '../cases/CreateCaseAction';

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
  node?: TwinNodeDetails;
  onClose?: () => void;
};

const VALUE_CLASS = 'mt-1 min-w-0 text-sm font-medium text-base-foreground';

export function TwinAssetCallout({ asset, node, onClose }: TwinAssetCalloutProps) {
  const {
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

  const size = node?.nodeId === asset.nodeId && node.box ? cdfBoxSize(node.box) : undefined;
  const facts = asset.metadata.slice(0, TWIN.CALLOUT_FACT_COUNT);
  const hiddenCount = asset.metadata.length - facts.length;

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
                  {asset.name}
                </h3>
                <p className="truncate text-sm text-muted-foreground">
                  {asset.description ?? CALLOUT_FALLBACK_DESCRIPTION}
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
          <dl className="property-grid property-grid--compact">
            <div className="property-cell">
              <dt className="property-label">{CALLOUT_SIZE_LABEL}</dt>
              <dd className={VALUE_CLASS}>{size ? formatDimensions(size) : CALLOUT_NO_SIZE}</dd>
            </div>
            <div className="property-cell">
              <dt className="property-label">{CALLOUT_MAPPED_PARTS_LABEL}</dt>
              <dd className={VALUE_CLASS}>{asset.mappedNodeCount}</dd>
            </div>
            <div className="property-cell col-span-2">
              <dt className="property-label">{CALLOUT_ASSET_ID_LABEL}</dt>
              <dd className={`${VALUE_CLASS} truncate font-mono text-xs`} title={asset.assetKey}>
                {asset.assetKey}
              </dd>
            </div>
            {facts.map((fact) => (
              <div key={fact.key} className="property-cell">
                <dt className="property-label truncate" title={fact.key}>
                  {fact.key}
                </dt>
                <dd className={`${VALUE_CLASS} truncate`} title={fact.value}>
                  {fact.value}
                </dd>
              </div>
            ))}
          </dl>
          {hiddenCount > 0 ? (
            <p className="border-t border-default px-4 py-2 text-sm text-muted-foreground">
              {formatMoreFieldsMessage(hiddenCount)}
            </p>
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
            assetName={asset.name}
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

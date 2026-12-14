import { IconX } from '@tabler/icons-react';

import { RETRY_LABEL } from '../../../constants/labels';
import {
  CALLOUT_ASSET_BADGE,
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
import { useThreeDCalloutViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDCalloutViewModel';
import { formatMoreFieldsMessage } from '../../../lib/twin/twinMessage';
import { cdfBoxSize, formatDimensions } from '../../../lib/twin/twinRules';
import type { TwinSceneAsset } from '../../../types/scene';
import type { TwinNodeDetails } from '../../../types/twin';
import { GeneralButton } from '../../general/GeneralButton';

import { TwinCalloutSeries } from './TwinCalloutSeries';

type TwinAssetCalloutProps = {
  asset: TwinSceneAsset;
  node?: TwinNodeDetails;
  onClose?: () => void;
};

const LABEL_CLASS = 'text-xs uppercase tracking-wider text-(--hud-ink-soft)';

export function TwinAssetCallout({ asset, node, onClose }: TwinAssetCalloutProps) {
  const {
    isLookingUp,
    hasLookupFailed,
    retryLookup,
    canOpenDetails,
    openDetails,
    items,
    hasMoreSeries,
    canShowSeries,
    isLoadingSeries,
    hasSeriesFailed,
    retrySeries,
  } = useThreeDCalloutViewModel(asset);

  const size = node?.nodeId === asset.nodeId && node.box ? cdfBoxSize(node.box) : undefined;
  const facts = asset.metadata.slice(0, TWIN.CALLOUT_FACT_COUNT);
  const hiddenCount = asset.metadata.length - facts.length;

  return (
    <div
      role="group"
      aria-label={`CDF asset ${asset.name}`}
      className="pointer-events-none flex max-h-(--callout-max-height) w-[20rem] flex-col"
    >
      <div
        data-fill="solid"
        className="hud-frame flex min-h-0 flex-col overflow-hidden text-popover-foreground shadow-2xl [--hud-cut:14px]"
      >
        <div className="m-px flex min-h-0 flex-1 flex-col overflow-hidden bg-(--neon-surface-deep)">
          <div className="callout-head flex shrink-0 items-center gap-3 border-b border-default py-3 pl-4 pr-3">
            <div className="flex min-w-0 flex-1 flex-col">
              <span className="line-clamp-2 break-words font-mono text-sm font-semibold tracking-wide">
                {asset.name}
              </span>
              <span className="truncate text-xs opacity-80">
                {asset.description ?? CALLOUT_FALLBACK_DESCRIPTION}
              </span>
            </div>
            <span className="hud-cut flex items-center gap-1.5 bg-black/25 px-2 py-0.5 text-xs font-medium uppercase tracking-wider [--hud-cut:4px]">
              <span aria-hidden className="size-1.5 rotate-45 bg-(--hud-accent)" />
              {CALLOUT_ASSET_BADGE}
            </span>
            {onClose ? (
              <GeneralButton
                type="button"
                variant="ghost"
                size="icon-sm"
                aria-label={CLOSE_CALLOUT_LABEL}
                title={CLOSE_CALLOUT_LABEL}
                onClick={onClose}
                className="pointer-events-auto -mr-1 shrink-0"
              >
                <IconX aria-hidden />
              </GeneralButton>
            ) : null}
          </div>
          <div
            role="region"
            aria-label={CALLOUT_DETAILS_LABEL}
            tabIndex={0}
            className="pointer-events-auto min-h-0 overflow-y-auto overscroll-contain bg-(--neon-surface-deep) focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            <dl className="grid grid-cols-2 gap-x-4 gap-y-3 px-4 py-3">
              <div className="col-span-2 pb-1.5">
                <dt className={LABEL_CLASS}>{CALLOUT_SIZE_LABEL}</dt>
                <dd className="font-mono text-lg font-semibold leading-6 tabular-nums">
                  {size ? formatDimensions(size) : CALLOUT_NO_SIZE}
                </dd>
              </div>
              <div>
                <dt className={LABEL_CLASS}>{CALLOUT_MAPPED_PARTS_LABEL}</dt>
                <dd className="font-mono text-sm tabular-nums">{asset.mappedNodeCount}</dd>
              </div>
              <div>
                <dt className={LABEL_CLASS}>{CALLOUT_ASSET_ID_LABEL}</dt>
                <dd className="truncate font-mono text-sm tabular-nums" title={asset.assetKey}>
                  {asset.assetKey}
                </dd>
              </div>
            </dl>
            {facts.length > 0 ? (
              <dl className="divide-y divide-default border-t border-default">
                {facts.map((fact) => (
                  <div
                    key={fact.key}
                    className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-4 py-2 text-xs"
                  >
                    <dt className="truncate text-(--hud-ink-soft)" title={fact.key}>
                      {fact.key}
                    </dt>
                    <dd className="truncate font-mono" title={fact.value}>
                      {fact.value}
                    </dd>
                  </div>
                ))}
                {hiddenCount > 0 ? (
                  <div className="px-4 py-2 text-xs text-(--hud-ink-soft)">
                    {formatMoreFieldsMessage(hiddenCount)}
                  </div>
                ) : null}
              </dl>
            ) : null}
            {canShowSeries ? (
              <TwinCalloutSeries
                items={items}
                hasMore={hasMoreSeries}
                isLoading={isLoadingSeries}
                hasFailed={hasSeriesFailed}
                onRetry={retrySeries}
              />
            ) : null}
            <div className="sticky bottom-0 flex flex-col gap-2 border-t border-default bg-(--neon-surface-deep) px-4 py-3">
              {isLookingUp ? (
                <p role="status" className="text-xs text-(--hud-ink-soft)">
                  {CALLOUT_LOOKUP_LOADING_MESSAGE}
                </p>
              ) : null}
              {hasLookupFailed ? (
                <p className="flex items-center justify-between gap-2 text-xs text-critical-foreground-strong">
                  {CALLOUT_LOOKUP_ERROR_MESSAGE}
                  <GeneralButton type="button" variant="secondary" size="sm" onClick={retryLookup}>
                    {RETRY_LABEL}
                  </GeneralButton>
                </p>
              ) : null}
              {!isLookingUp && !hasLookupFailed && !canOpenDetails ? (
                <p className="text-xs text-(--hud-ink-soft)">{CALLOUT_NOT_IN_REGISTER_MESSAGE}</p>
              ) : null}
              <GeneralButton
                type="button"
                disabled={!canOpenDetails}
                onClick={openDetails}
                className="self-start"
              >
                {SEE_MORE_DETAILS_LABEL}
              </GeneralButton>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

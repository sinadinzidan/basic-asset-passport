import { IconX } from '@tabler/icons-react';

import {
  CALLOUT_ASSET_BADGE,
  CALLOUT_ASSET_ID_LABEL,
  CALLOUT_DETAILS_LABEL,
  CALLOUT_FALLBACK_DESCRIPTION,
  CALLOUT_FOOTER_LABEL,
  CALLOUT_MAPPED_PARTS_LABEL,
  CALLOUT_NO_SIZE,
  CALLOUT_SIZE_LABEL,
  CLOSE_CALLOUT_LABEL,
  TWIN,
} from '../../../constants/threeD';
import { formatMoreFieldsMessage } from '../../../lib/twin/twinMessage';
import { cdfBoxSize, formatDimensions } from '../../../lib/twin/twinRules';
import type { TwinAsset, TwinNodeDetails } from '../../../types/twin';
import { GeneralButton } from '../../general/GeneralButton';

type TwinAssetCalloutProps = {
  asset: TwinAsset;
  node?: TwinNodeDetails;
  onClose?: () => void;
};

const LABEL_CLASS = 'text-xs uppercase tracking-wider text-muted-foreground';

export function TwinAssetCallout({ asset, node, onClose }: TwinAssetCalloutProps) {
  const size = node?.nodeId === asset.nodeId && node.box ? cdfBoxSize(node.box) : undefined;
  const facts = asset.metadata.slice(0, TWIN.CALLOUT_FACT_COUNT);
  const hiddenCount = asset.metadata.length - facts.length;

  return (
    <div
      role="group"
      aria-label={`CDF asset ${asset.name}`}
      className="pointer-events-none flex max-h-(--callout-max-height) w-[19rem] flex-col"
    >
      <div
        data-fill="solid"
        className="hud-frame flex min-h-0 flex-col overflow-hidden text-popover-foreground [--hud-cut:14px]"
      >
        <div className="callout-head m-px flex shrink-0 items-center gap-3 py-2 pl-4 pr-3">
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="truncate font-mono text-sm font-semibold tracking-wide">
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
          className="pointer-events-auto min-h-0 overflow-y-auto overscroll-contain focus-visible:outline-2 focus-visible:-outline-offset-2"
        >
          <dl className="grid grid-cols-2 gap-x-3 px-4 py-2.5">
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
                  className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-3 px-4 py-1.5 text-xs"
                >
                  <dt className="truncate text-muted-foreground" title={fact.key}>
                    {fact.key}
                  </dt>
                  <dd className="truncate font-mono" title={fact.value}>
                    {fact.value}
                  </dd>
                </div>
              ))}
              {hiddenCount > 0 ? (
                <div className="px-4 py-1.5 text-xs text-muted-foreground">
                  {formatMoreFieldsMessage(hiddenCount)}
                </div>
              ) : null}
            </dl>
          ) : null}
          <div className="border-t border-default px-3 py-1.5 text-xs uppercase tracking-wider text-muted-foreground">
            {CALLOUT_FOOTER_LABEL}
          </div>
        </div>
      </div>
    </div>
  );
}

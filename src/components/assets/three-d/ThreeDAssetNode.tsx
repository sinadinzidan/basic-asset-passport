import { Badge } from '@cognite/aura/components/badge';
import { IconBuildingFactory2, IconChevronRight, type TablerIcon } from '@tabler/icons-react';

import { PLANT_LABEL } from '../../../constants/threeD';
import { getInstanceKey } from '../../../lib/instanceKey';
import { formatChildAssetCount, formatChildAssetsToggleLabel } from '../../../lib/twin/twinMessage';
import { cn } from '../../../lib/utils';
import type { AssetListItem } from '../../../types/asset';

import { useThreeDAssetTree } from './threeDAssetTreeContext';
import { ThreeDLocalAssetChildren } from './ThreeDLocalAssetChildren';
import { ThreeDRemoteAssetChildren } from './ThreeDRemoteAssetChildren';

type ThreeDAssetNodeProps = {
  asset: AssetListItem;
};

export function ThreeDAssetNode({ asset }: ThreeDAssetNodeProps) {
  const { branches, selectedKey, isPlantShown, onSelect } = useThreeDAssetTree();

  const name = asset.name ?? asset.externalId;
  const canExpand = branches !== undefined && asset.childCount !== 0;
  const isExpanded = canExpand && (branches?.isExpanded(asset) ?? false);
  const childrenOf = branches?.childrenOf;

  function handleSelect(): void {
    onSelect(asset);

    if (canExpand) branches?.onToggle(asset);
  }

  function handleToggle(): void {
    branches?.onToggle(asset);
  }

  function renderChild(child: AssetListItem) {
    return <ThreeDAssetNode key={getInstanceKey(child)} asset={child} />;
  }

  return (
    <li>
      <div className="asset-tree-row flex items-stretch">
        {branches && !canExpand ? <span aria-hidden className="w-8 shrink-0" /> : null}
        {canExpand ? (
          <button
            type="button"
            aria-expanded={isExpanded}
            aria-label={formatChildAssetsToggleLabel(name, isExpanded)}
            onClick={handleToggle}
            className="flex shrink-0 cursor-pointer items-start pt-3.5 pr-1 pl-3 text-muted-foreground focus-visible:outline-2 focus-visible:-outline-offset-2"
          >
            <IconChevronRight
              aria-hidden
              className={cn('size-4 transition-transform', isExpanded && 'rotate-90')}
            />
          </button>
        ) : null}
        <button
          type="button"
          aria-pressed={getInstanceKey(asset) === selectedKey}
          onClick={handleSelect}
          className={cn(
            'flex min-w-0 flex-1 cursor-pointer flex-col gap-1 py-3 pr-5 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2',
            branches ? 'pl-1' : 'pl-5',
          )}
        >
          <span className="flex w-full items-center gap-2">
            <span className="min-w-0 truncate font-medium">{name}</span>
            {asset.childCount ? (
              <Badge data-tone="neutral" variant="secondary" className="tabular-nums">
                <span aria-hidden>{asset.childCount}</span>
                <span className="sr-only">{formatChildAssetCount(asset.childCount)}</span>
              </Badge>
            ) : null}
          </span>
          {isPlantShown && asset.plantName ? (
            <span className="flex w-full items-center text-muted-foreground">
              <AssetFact icon={IconBuildingFactory2} label={PLANT_LABEL} value={asset.plantName} />
            </span>
          ) : null}
        </button>
      </div>
      {isExpanded && childrenOf ? (
        <ThreeDLocalAssetChildren items={childrenOf(asset)} renderChild={renderChild} />
      ) : null}
      {isExpanded && !childrenOf ? (
        <ThreeDRemoteAssetChildren parent={asset} renderChild={renderChild} />
      ) : null}
    </li>
  );
}

type AssetFactProps = {
  icon: TablerIcon;
  label: string;
  value: string;
};

function AssetFact({ icon: Icon, label, value }: AssetFactProps) {
  return (
    <span className="flex min-w-0 items-center gap-1.5">
      <Icon aria-hidden className="size-4 shrink-0" />
      <span className="sr-only">{label}</span>
      <span className="truncate">{value}</span>
    </span>
  );
}

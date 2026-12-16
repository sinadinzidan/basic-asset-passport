import { Loader } from '@cognite/aura/components/loader';
import { Switch } from '@cognite/aura/components/switch';
import {
  IconBuildingFactory2,
  IconChevronRight,
  IconMapPin,
  type TablerIcon,
} from '@tabler/icons-react';
import { useRef, type KeyboardEvent } from 'react';

import { ASSET_SEARCH_TRUNCATED_MESSAGE } from '../../../constants/assets';
import { ARROW_DOWN_KEY } from '../../../constants/keyboard';
import { FUNCTIONAL_LOCATION_LABEL } from '../../../constants/labels';
import {
  ASSET_LIST_EMPTY_MESSAGE,
  ASSET_LIST_FAILED_TITLE,
  ASSET_LIST_LOADING_MESSAGE,
  ASSET_SEARCH_LABEL,
  ASSET_SEARCH_PLACEHOLDER,
  ASSETS_PANEL_DESCRIPTION,
  ASSETS_PANEL_TITLE,
  CHILD_ASSETS_FAILED_TITLE,
  CHILD_ASSETS_LOADING_MESSAGE,
  CONNECTION_HINT,
  NO_CHILD_ASSETS_MESSAGE,
  PLANT_LABEL,
  SEE_MORE_ASSETS_LABEL,
  THREE_D_ONLY_EMPTY_MESSAGE,
  THREE_D_ONLY_LABEL,
} from '../../../constants/threeD';
import { useThreeDAssetChildrenViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDAssetChildrenViewModel';
import {
  useThreeDAssetListViewModel,
  type SceneAssetKeys,
} from '../../../hooks/assets/three-d/view-models/useThreeDAssetListViewModel';
import { useThreeDLocalChildrenViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDLocalChildrenViewModel';
import { getErrorReason } from '../../../lib/errorReason';
import { getInstanceKey } from '../../../lib/instanceKey';
import { getNextListIndex } from '../../../lib/listNavigation';
import {
  formatChildAssetCount,
  formatChildAssetsToggleLabel,
  formatNoAssetMatchMessage,
} from '../../../lib/twin/twinMessage';
import { cn } from '../../../lib/utils';
import type { AssetIdentifier, AssetListItem } from '../../../types/asset';
import { LoadingNotice, RetryAlert, ShowMoreButton } from '../../general';
import { AssetSearchField } from '../AssetSearchField';

type ThreeDAssetListProps = {
  selectedAsset?: AssetIdentifier;
  sceneName?: string;
  sceneAssets?: SceneAssetKeys;
};

export function ThreeDAssetList({ selectedAsset, sceneName, sceneAssets }: ThreeDAssetListProps) {
  const {
    assets,
    searchQuery,
    isSearching,
    isSearchTruncated,
    canSeeMore,
    isLoadingMore,
    error,
    isFetching,
    isPending,
    retry,
    changeSearchQuery,
    seeMore,
    isPlantShown,
    isTree,
    findAsset,
    isExpanded,
    toggleAsset,
    isThreeDOnly,
    changeThreeDOnly,
    childrenOf,
  } = useThreeDAssetListViewModel(sceneName, sceneAssets);
  const listReference = useRef<HTMLUListElement>(null);

  const isReady = !isPending && !error;
  const hasAssets = !isPending && assets.length > 0;
  const selectedKey = selectedAsset ? getInstanceKey(selectedAsset) : undefined;

  function listButtons(): HTMLButtonElement[] {
    return Array.from(listReference.current?.querySelectorAll('button[aria-pressed]') ?? []);
  }

  function handleEnterList(event: KeyboardEvent<HTMLDivElement>): void {
    const [firstButton] = listButtons();

    if (event.key !== ARROW_DOWN_KEY || !firstButton) return;

    event.preventDefault();
    firstButton.focus();
  }

  function handleMoveInList(event: KeyboardEvent<HTMLUListElement>): void {
    const buttons = listButtons();
    const index = buttons.findIndex((button) => button === document.activeElement);
    const nextIndex = getNextListIndex({ key: event.key, index, count: buttons.length });

    if (index < 0 || nextIndex === undefined) return;

    event.preventDefault();
    buttons[nextIndex]?.focus();
  }

  return (
    <section aria-label={ASSETS_PANEL_TITLE} className="flex min-h-0 flex-1 flex-col">
      <div
        className="flex shrink-0 flex-col gap-3 border-b border-default px-5 py-4"
        onKeyDown={handleEnterList}
      >
        <div>
          <h2 className="text-base font-semibold">{ASSETS_PANEL_TITLE}</h2>
          <p className="text-sm text-muted-foreground">{ASSETS_PANEL_DESCRIPTION}</p>
        </div>
        <div className="flex">
          <Switch
            label={THREE_D_ONLY_LABEL}
            checked={isThreeDOnly}
            onCheckedChange={changeThreeDOnly}
          />
        </div>
        <AssetSearchField
          value={searchQuery}
          onChange={changeSearchQuery}
          label={ASSET_SEARCH_LABEL}
          placeholder={ASSET_SEARCH_PLACEHOLDER}
        />
      </div>
      {isPending ? <LoadingNotice message={ASSET_LIST_LOADING_MESSAGE} /> : null}
      {error && !hasAssets ? (
        <RetryAlert
          title={ASSET_LIST_FAILED_TITLE}
          description={CONNECTION_HINT}
          reason={getErrorReason(error)}
          isRetrying={isFetching}
          onRetry={retry}
        />
      ) : null}
      {isReady && assets.length === 0 ? (
        <p className="px-5 py-3 text-sm text-muted-foreground">
          {readEmptyMessage({ isSearching, isThreeDOnly, searchQuery })}
        </p>
      ) : null}
      {hasAssets ? (
        <ul
          ref={listReference}
          onKeyDown={handleMoveInList}
          className="asset-tree min-h-0 flex-1 divide-y overflow-y-auto bg-muted-background/80"
        >
          {assets.map((asset) => (
            <ThreeDAssetNode
              key={getInstanceKey(asset)}
              asset={asset}
              tree={isTree ? { isExpanded, onToggle: toggleAsset, childrenOf } : undefined}
              isPlantShown={isPlantShown}
              selectedKey={selectedKey}
              onSelect={findAsset}
            />
          ))}
          {error ? (
            <li>
              <RetryAlert
                title={ASSET_LIST_FAILED_TITLE}
                description={CONNECTION_HINT}
                reason={getErrorReason(error)}
                isRetrying={isFetching}
                onRetry={retry}
              />
            </li>
          ) : null}
          {!error && canSeeMore ? (
            <li className="px-5 py-2">
              <ShowMoreButton
                label={SEE_MORE_ASSETS_LABEL}
                isLoading={isLoadingMore}
                onShowMore={seeMore}
                isCompact
              />
            </li>
          ) : null}
        </ul>
      ) : null}
      {isReady && isSearchTruncated ? (
        <p className="shrink-0 border-t border-default px-5 py-3 text-sm text-muted-foreground">
          {ASSET_SEARCH_TRUNCATED_MESSAGE}
        </p>
      ) : null}
    </section>
  );
}

type EmptyMessageOptions = { isSearching: boolean; isThreeDOnly: boolean; searchQuery: string };

function readEmptyMessage({ isSearching, isThreeDOnly, searchQuery }: EmptyMessageOptions): string {
  if (isSearching) return formatNoAssetMatchMessage(searchQuery);

  return isThreeDOnly ? THREE_D_ONLY_EMPTY_MESSAGE : ASSET_LIST_EMPTY_MESSAGE;
}

type AssetTree = {
  isExpanded: (asset: AssetIdentifier) => boolean;
  onToggle: (asset: AssetIdentifier) => void;
  childrenOf?: (asset: AssetIdentifier) => AssetListItem[];
};

type ThreeDAssetNodeProps = {
  asset: AssetListItem;
  tree?: AssetTree;
  selectedKey?: string;
  isPlantShown: boolean;
  onSelect: (asset: AssetListItem) => void;
};

function ThreeDAssetNode({
  asset,
  tree,
  selectedKey,
  isPlantShown,
  onSelect,
}: ThreeDAssetNodeProps) {
  const name = asset.name ?? asset.externalId;
  const canExpand = tree !== undefined && asset.childCount !== 0;
  const isExpanded = canExpand && (tree?.isExpanded(asset) ?? false);

  function handleSelect(): void {
    onSelect(asset);

    if (canExpand) tree?.onToggle(asset);
  }

  function handleToggle(): void {
    tree?.onToggle(asset);
  }

  return (
    <li>
      <div className="asset-tree-row flex items-stretch">
        {tree && !canExpand ? <span aria-hidden className="w-8 shrink-0" /> : null}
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
            tree ? 'pl-1' : 'pl-5',
          )}
        >
          <span className="flex w-full items-center gap-2">
            <span className="min-w-0 truncate font-medium">{name}</span>
            {asset.childCount ? (
              <span className="shrink-0 rounded-sm bg-muted px-1.5 text-xs text-muted-foreground tabular-nums">
                <span aria-hidden>{asset.childCount}</span>
                <span className="sr-only">{formatChildAssetCount(asset.childCount)}</span>
              </span>
            ) : null}
          </span>
          <span className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground">
            <AssetFact
              icon={IconMapPin}
              label={FUNCTIONAL_LOCATION_LABEL}
              value={asset.externalId}
            />
            {isPlantShown && asset.plantName ? (
              <AssetFact icon={IconBuildingFactory2} label={PLANT_LABEL} value={asset.plantName} />
            ) : null}
          </span>
        </button>
      </div>
      {tree && isExpanded && tree.childrenOf ? (
        <ThreeDLocalAssetChildren
          items={tree.childrenOf(asset)}
          tree={tree}
          selectedKey={selectedKey}
          isPlantShown={isPlantShown}
          onSelect={onSelect}
        />
      ) : null}
      {tree && isExpanded && !tree.childrenOf ? (
        <ThreeDAssetChildren
          parent={asset}
          tree={tree}
          selectedKey={selectedKey}
          isPlantShown={isPlantShown}
          onSelect={onSelect}
        />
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

type ThreeDAssetChildrenProps = {
  parent: AssetListItem;
  tree: AssetTree;
  selectedKey?: string;
  isPlantShown: boolean;
  onSelect: (asset: AssetListItem) => void;
};

function ThreeDAssetChildren({
  parent,
  tree,
  selectedKey,
  isPlantShown,
  onSelect,
}: ThreeDAssetChildrenProps) {
  const children = useThreeDAssetChildrenViewModel(parent);

  return (
    <AssetChildRows
      rows={children}
      tree={tree}
      selectedKey={selectedKey}
      isPlantShown={isPlantShown}
      onSelect={onSelect}
    />
  );
}

type ThreeDLocalAssetChildrenProps = Omit<ThreeDAssetChildrenProps, 'parent'> & {
  items: AssetListItem[];
};

function ThreeDLocalAssetChildren({
  items,
  tree,
  selectedKey,
  isPlantShown,
  onSelect,
}: ThreeDLocalAssetChildrenProps) {
  const children = useThreeDLocalChildrenViewModel(items);

  return (
    <AssetChildRows
      rows={children}
      tree={tree}
      selectedKey={selectedKey}
      isPlantShown={isPlantShown}
      onSelect={onSelect}
    />
  );
}

type AssetChildRowsState = {
  children: AssetListItem[];
  hasNoChildren: boolean;
  canSeeMore: boolean;
  isLoadingMore: boolean;
  error: Error | null | undefined;
  isFetching: boolean;
  isPending: boolean;
  seeMore: () => void;
  retry: () => void;
};

type AssetChildRowsProps = Omit<ThreeDAssetChildrenProps, 'parent'> & {
  rows: AssetChildRowsState;
};

function AssetChildRows({ rows, tree, selectedKey, isPlantShown, onSelect }: AssetChildRowsProps) {
  const {
    children,
    hasNoChildren,
    canSeeMore,
    isLoadingMore,
    error,
    isFetching,
    isPending,
    seeMore,
    retry,
  } = rows;

  return (
    <ul className="ml-5 divide-y border-t border-l">
      {children.map((child) => (
        <ThreeDAssetNode
          key={getInstanceKey(child)}
          asset={child}
          tree={tree}
          selectedKey={selectedKey}
          isPlantShown={isPlantShown}
          onSelect={onSelect}
        />
      ))}
      {isPending ? (
        <li
          role="status"
          className="flex items-center gap-2 px-5 py-3 text-sm text-muted-foreground"
        >
          <Loader aria-hidden size={16} />
          {CHILD_ASSETS_LOADING_MESSAGE}
        </li>
      ) : null}
      {hasNoChildren ? (
        <li className="px-5 py-3 text-sm text-muted-foreground">{NO_CHILD_ASSETS_MESSAGE}</li>
      ) : null}
      {error ? (
        <li>
          <RetryAlert
            title={CHILD_ASSETS_FAILED_TITLE}
            description={CONNECTION_HINT}
            reason={getErrorReason(error)}
            isRetrying={isFetching}
            onRetry={retry}
          />
        </li>
      ) : null}
      {!error && canSeeMore ? (
        <li className="px-5 py-2">
          <ShowMoreButton
            label={SEE_MORE_ASSETS_LABEL}
            isLoading={isLoadingMore}
            onShowMore={seeMore}
            isCompact
          />
        </li>
      ) : null}
    </ul>
  );
}

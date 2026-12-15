import { Search } from '@cognite/aura/components/search';
import { useRef, type ChangeEvent, type KeyboardEvent } from 'react';

import { ARROW_DOWN_KEY } from '../../../constants/keyboard';
import {
  ASSET_LIST_EMPTY_MESSAGE,
  ASSET_LIST_FAILED_TITLE,
  ASSET_LIST_LOADING_MESSAGE,
  ASSET_SEARCH_LABEL,
  ASSET_SEARCH_PLACEHOLDER,
  ASSETS_PANEL_DESCRIPTION,
  ASSETS_PANEL_TITLE,
  CONNECTION_HINT,
  SHOW_MORE_ASSETS_LABEL,
} from '../../../constants/threeD';
import { useThreeDAssetListViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDAssetListViewModel';
import { getStatusTone } from '../../../lib/assetStatus';
import { getErrorReason } from '../../../lib/errorReason';
import { getInstanceKey } from '../../../lib/instanceKey';
import { getNextListIndex } from '../../../lib/listNavigation';
import { formatAssetListMessage, formatNoAssetMatchMessage } from '../../../lib/twin/twinMessage';
import type { AssetIdentifier, AssetListItem } from '../../../types/asset';
import { LoadingNotice, RetryAlert, ShowMoreButton, StatusPill } from '../../general';

type ThreeDAssetListProps = {
  selectedAsset?: AssetIdentifier;
};

const DETAIL_SEPARATOR = ' · ';

export function ThreeDAssetList({ selectedAsset }: ThreeDAssetListProps) {
  const {
    search,
    changeSearch,
    assets,
    hasMore,
    isLoadingMore,
    error,
    isFetching,
    isPending,
    retry,
    showMore,
    findAsset,
  } = useThreeDAssetListViewModel();
  const listReference = useRef<HTMLUListElement>(null);

  const hasSearch = search.trim().length > 0;
  const isReady = !isPending && !error;
  const selectedKey = selectedAsset ? getInstanceKey(selectedAsset) : undefined;

  function listButtons(): HTMLButtonElement[] {
    return Array.from(listReference.current?.querySelectorAll('button[aria-pressed]') ?? []);
  }

  function handleSearchChange(event: ChangeEvent<HTMLInputElement>): void {
    changeSearch(event.target.value);
  }

  function handleSearchClear(): void {
    changeSearch('');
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
        <Search
          placeholder={ASSET_SEARCH_PLACEHOLDER}
          aria-label={ASSET_SEARCH_LABEL}
          value={search}
          onChange={handleSearchChange}
          onClear={handleSearchClear}
        />
      </div>
      {isPending ? <LoadingNotice message={ASSET_LIST_LOADING_MESSAGE} /> : null}
      {error ? (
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
          {hasSearch ? formatNoAssetMatchMessage(search) : ASSET_LIST_EMPTY_MESSAGE}
        </p>
      ) : null}
      {isReady && assets.length > 0 ? (
        <ul
          ref={listReference}
          onKeyDown={handleMoveInList}
          className="min-h-0 flex-1 divide-y divide-default overflow-y-auto bg-muted-background/80"
        >
          {assets.map((asset) => (
            <ThreeDAssetRow
              key={getInstanceKey(asset)}
              asset={asset}
              isSelected={getInstanceKey(asset) === selectedKey}
              onSelect={findAsset}
            />
          ))}
          {hasMore ? (
            <li className="px-5 py-3">
              <ShowMoreButton
                label={SHOW_MORE_ASSETS_LABEL}
                isLoading={isLoadingMore}
                onShowMore={showMore}
              />
            </li>
          ) : null}
        </ul>
      ) : null}
      {isReady && assets.length > 0 ? (
        <p
          aria-live="polite"
          className="shrink-0 border-t border-default px-5 py-3 text-sm text-muted-foreground"
        >
          {formatAssetListMessage({ count: assets.length, hasMore, hasSearch })}
        </p>
      ) : null}
    </section>
  );
}

type ThreeDAssetRowProps = {
  asset: AssetListItem;
  isSelected: boolean;
  onSelect: (asset: AssetListItem) => void;
};

function ThreeDAssetRow({ asset, isSelected, onSelect }: ThreeDAssetRowProps) {
  const detail = [asset.externalId, asset.plantName].filter(Boolean).join(DETAIL_SEPARATOR);

  function handleClick(): void {
    onSelect(asset);
  }

  return (
    <li>
      <button
        type="button"
        aria-pressed={isSelected}
        onClick={handleClick}
        className="asset-row flex w-full cursor-pointer flex-col gap-1 px-5 py-3 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2"
      >
        <span className="w-full truncate font-medium">{asset.name ?? asset.externalId}</span>
        <span className="flex w-full flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <span className="min-w-0 truncate text-muted-foreground">{detail}</span>
          {asset.flocStatus ? (
            <StatusPill status={asset.flocStatus} tone={getStatusTone(asset.flocStatus)} />
          ) : null}
        </span>
      </button>
    </li>
  );
}

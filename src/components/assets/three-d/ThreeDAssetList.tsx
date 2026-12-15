import { useRef, type KeyboardEvent } from 'react';

import {
  ASSET_SEARCH_TRUNCATED_MESSAGE,
  ASSETS_LATER_PAGE_ERROR_DESCRIPTION,
} from '../../../constants/assets';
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
  ASSET_LIST_PAGINATION_LABEL,
  GO_TO_FIRST_PAGE_LABEL,
} from '../../../constants/threeD';
import { useThreeDAssetListViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDAssetListViewModel';
import { getStatusTone } from '../../../lib/assetStatus';
import { getErrorReason } from '../../../lib/errorReason';
import { getInstanceKey } from '../../../lib/instanceKey';
import { getNextListIndex } from '../../../lib/listNavigation';
import { formatNoAssetMatchMessage } from '../../../lib/twin/twinMessage';
import type { AssetIdentifier, AssetListItem } from '../../../types/asset';
import {
  CursorPagination,
  GeneralButton,
  LoadingNotice,
  RetryAlert,
  StatusPill,
} from '../../general';
import { AssetSearchField } from '../AssetSearchField';

type ThreeDAssetListProps = {
  selectedAsset?: AssetIdentifier;
};

const DETAIL_SEPARATOR = ' · ';

export function ThreeDAssetList({ selectedAsset }: ThreeDAssetListProps) {
  const {
    assets,
    searchQuery,
    isSearching,
    isSearchTruncated,
    pageNumber,
    isOnLaterPage,
    hasNextPage,
    error,
    isFetching,
    isPending,
    retry,
    changeSearchQuery,
    goToNextPage,
    goToPreviousPage,
    goToFirstPage,
    findAsset,
  } = useThreeDAssetListViewModel();
  const listReference = useRef<HTMLUListElement>(null);

  const isReady = !isPending && !error;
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
        <AssetSearchField
          value={searchQuery}
          onChange={changeSearchQuery}
          label={ASSET_SEARCH_LABEL}
          placeholder={ASSET_SEARCH_PLACEHOLDER}
        />
      </div>
      {isPending ? <LoadingNotice message={ASSET_LIST_LOADING_MESSAGE} /> : null}
      {error ? (
        <div className="flex flex-col items-start gap-3">
          <RetryAlert
            title={ASSET_LIST_FAILED_TITLE}
            description={isOnLaterPage ? ASSETS_LATER_PAGE_ERROR_DESCRIPTION : CONNECTION_HINT}
            reason={getErrorReason(error)}
            isRetrying={isFetching}
            onRetry={retry}
          />
          {isOnLaterPage ? (
            <GeneralButton className="mx-5 mb-3" onClick={goToFirstPage} variant="outline">
              {GO_TO_FIRST_PAGE_LABEL}
            </GeneralButton>
          ) : null}
        </div>
      ) : null}
      {isReady && assets.length === 0 ? (
        <p className="px-5 py-3 text-sm text-muted-foreground">
          {isSearching ? formatNoAssetMatchMessage(searchQuery) : ASSET_LIST_EMPTY_MESSAGE}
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
        </ul>
      ) : null}
      {isReady && isSearchTruncated ? (
        <p className="shrink-0 border-t border-default px-5 py-3 text-sm text-muted-foreground">
          {ASSET_SEARCH_TRUNCATED_MESSAGE}
        </p>
      ) : null}
      {isReady && !isSearching ? (
        <div className="shrink-0 border-t border-default">
          <CursorPagination
            label={ASSET_LIST_PAGINATION_LABEL}
            pageNumber={pageNumber}
            hasPreviousPage={isOnLaterPage}
            hasNextPage={hasNextPage}
            isFetching={isFetching}
            onPreviousPage={goToPreviousPage}
            onNextPage={goToNextPage}
          />
        </div>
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

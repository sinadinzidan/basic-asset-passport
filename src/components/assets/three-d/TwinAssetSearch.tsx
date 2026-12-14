import { Search } from '@cognite/aura/components/search';
import { useRef, type KeyboardEvent } from 'react';

import { ARROW_DOWN_KEY } from '../../../constants/keyboard';
import {
  ASSET_QUALIFIER,
  ASSET_SEARCH_LABEL,
  ASSET_SEARCH_PLACEHOLDER,
  ASSETS_FAILED_TITLE,
  ASSETS_LOADING_MESSAGE,
  ASSETS_PANEL_DESCRIPTION,
  ASSETS_PANEL_TITLE,
  CONNECTION_HINT,
  NO_ASSETS_MESSAGE,
} from '../../../constants/threeD';
import { getErrorReason } from '../../../lib/errorReason';
import { getNextListIndex } from '../../../lib/listNavigation';
import { formatMappedPartsMessage, formatAssetSearchMessage } from '../../../lib/twin/twinMessage';
import type { TwinAsset } from '../../../types/twin';
import { LoadingNotice } from '../../general/LoadingNotice';
import { RetryAlert } from '../../general/RetryAlert';

type TwinAssetSearchProps<Asset extends TwinAsset> = {
  search: string;
  onSearch: (search: string) => void;
  matches: Asset[];
  matchCount: number;
  assetCount: number;
  getKey: (asset: Asset) => string;
  selectedAssetKey?: string;
  onSelect: (asset: Asset) => void;
  isLoading: boolean;
  error?: Error;
  onRetry: () => void;
  isRetrying?: boolean;
};

function getDetail(asset: TwinAsset): string {
  return asset.description ?? formatMappedPartsMessage(asset.mappedNodeCount);
}

export function TwinAssetSearch<Asset extends TwinAsset>({
  search,
  onSearch,
  matches,
  matchCount,
  assetCount,
  getKey,
  selectedAssetKey,
  onSelect,
  isLoading,
  error,
  onRetry,
  isRetrying = false,
}: TwinAssetSearchProps<Asset>) {
  const listReference = useRef<HTMLUListElement>(null);
  const hasSearch = search.trim().length > 0;
  const isReady = !isLoading && !error;

  function listButtons(): HTMLButtonElement[] {
    return Array.from(listReference.current?.querySelectorAll('button') ?? []);
  }

  function enterList(event: KeyboardEvent<HTMLDivElement>): void {
    const [firstButton] = listButtons();

    if (event.key !== ARROW_DOWN_KEY || !firstButton) return;

    event.preventDefault();
    firstButton.focus();
  }

  function moveInList(event: KeyboardEvent<HTMLUListElement>): void {
    const buttons = listButtons();
    const index = buttons.findIndex((button) => button === document.activeElement);
    const nextIndex = getNextListIndex({ key: event.key, index, count: buttons.length });

    if (index < 0 || nextIndex === undefined) return;

    event.preventDefault();
    buttons[nextIndex]?.focus();
  }

  return (
    <section aria-label={ASSET_SEARCH_PLACEHOLDER} className="flex min-h-0 flex-1 flex-col">
      <div
        className="flex shrink-0 flex-col gap-3 border-b border-default px-5 py-4"
        onKeyDown={enterList}
      >
        <div>
          <h2 className="text-base font-semibold">{ASSETS_PANEL_TITLE}</h2>
          <p className="text-sm text-muted-foreground">{ASSETS_PANEL_DESCRIPTION}</p>
        </div>
        <Search
          placeholder={ASSET_SEARCH_PLACEHOLDER}
          aria-label={ASSET_SEARCH_LABEL}
          value={search}
          onChange={(event) => onSearch(event.target.value)}
          onClear={() => onSearch('')}
          disabled={isReady && assetCount === 0}
        />
      </div>
      {isLoading ? <LoadingNotice message={ASSETS_LOADING_MESSAGE} /> : null}
      {error ? (
        <RetryAlert
          title={ASSETS_FAILED_TITLE}
          description={CONNECTION_HINT}
          reason={getErrorReason(error)}
          isRetrying={isRetrying}
          onRetry={onRetry}
        />
      ) : null}
      {isReady && assetCount === 0 ? (
        <p className="px-5 py-3 text-sm text-muted-foreground">{NO_ASSETS_MESSAGE}</p>
      ) : null}
      {isReady && assetCount > 0 && matches.length === 0 ? (
        <p className="px-5 py-3 text-sm text-muted-foreground">
          No assets match “{search.trim()}”.
        </p>
      ) : null}
      {isReady && matches.length > 0 ? (
        <ul
          ref={listReference}
          onKeyDown={moveInList}
          className="min-h-0 flex-1 divide-y divide-default overflow-y-auto bg-muted-background/80"
        >
          {matches.map((asset) => {
            const key = getKey(asset);
            const isSelected = key === selectedAssetKey;

            return (
              <li key={key}>
                <button
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => onSelect(asset)}
                  className="asset-row flex w-full cursor-pointer flex-col gap-0.5 px-5 py-3 text-left text-sm focus-visible:outline-2 focus-visible:-outline-offset-2"
                >
                  <span className="truncate font-medium">{asset.name}</span>
                  <span className="truncate text-muted-foreground">{getDetail(asset)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {isReady && assetCount > 0 ? (
        <p
          aria-live="polite"
          className="shrink-0 border-t border-default px-5 py-3 text-sm text-muted-foreground"
        >
          {formatAssetSearchMessage({
            shownCount: matches.length,
            matchCount,
            assetCount,
            hasSearch,
            qualifier: ASSET_QUALIFIER,
          })}
        </p>
      ) : null}
    </section>
  );
}

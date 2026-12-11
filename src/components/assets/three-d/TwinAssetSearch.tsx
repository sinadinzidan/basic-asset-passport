import { Search } from '@cognite/aura/components/search';
import { useRef, type KeyboardEvent } from 'react';

import { ARROW_DOWN_KEY } from '../../../constants/keyboard';
import {
  ASSET_QUALIFIER,
  ASSET_SEARCH_LABEL,
  ASSET_SEARCH_PLACEHOLDER,
  ASSETS_FAILED_TITLE,
  ASSETS_LOADING_MESSAGE,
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
      <div className="shrink-0 border-b border-default p-3" onKeyDown={enterList}>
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
        <p className="px-3 py-2 text-xs text-muted-foreground">{NO_ASSETS_MESSAGE}</p>
      ) : null}
      {isReady && assetCount > 0 && matches.length === 0 ? (
        <p className="px-3 py-2 text-xs text-muted-foreground">
          No assets match “{search.trim()}”.
        </p>
      ) : null}
      {isReady && matches.length > 0 ? (
        <ul
          ref={listReference}
          onKeyDown={moveInList}
          className="min-h-0 flex-1 overflow-y-auto p-1.5"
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
                  className={`hud-cut flex w-full flex-col px-2.5 py-1.5 text-left [--hud-cut:4px] focus-visible:outline-2 ${
                    isSelected ? 'bg-muted-background' : 'hover:bg-muted-background'
                  }`}
                >
                  <span className="truncate font-mono text-sm font-medium">{asset.name}</span>
                  <span className="truncate text-xs text-muted-foreground">{getDetail(asset)}</span>
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
      {isReady && assetCount > 0 ? (
        <p
          aria-live="polite"
          className="shrink-0 border-t border-default px-3 py-1.5 text-xs uppercase tracking-wider text-muted-foreground"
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

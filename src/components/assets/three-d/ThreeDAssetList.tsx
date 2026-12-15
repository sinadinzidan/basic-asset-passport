import { Label } from '@cognite/aura/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@cognite/aura/components/select';
import { useId, useRef, type KeyboardEvent } from 'react';

import { ASSET_SEARCH_TRUNCATED_MESSAGE } from '../../../constants/assets';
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
  SEE_MORE_ASSETS_LABEL,
  ALL_PLANTS_LABEL,
  ALL_PLANTS_VALUE,
  LOADING_PLANTS_MESSAGE,
  PLANT_PICKER_LABEL,
  PLANTS_UNAVAILABLE_MESSAGE,
} from '../../../constants/threeD';
import { useThreeDAssetListViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDAssetListViewModel';
import { getStatusTone } from '../../../lib/assetStatus';
import { getErrorReason } from '../../../lib/errorReason';
import { getInstanceKey } from '../../../lib/instanceKey';
import { getNextListIndex } from '../../../lib/listNavigation';
import { formatNoAssetMatchMessage } from '../../../lib/twin/twinMessage';
import type { AssetIdentifier, AssetListItem } from '../../../types/asset';
import { LoadingNotice, RetryAlert, ShowMoreButton, StatusPill } from '../../general';
import { AssetSearchField } from '../AssetSearchField';

type ThreeDAssetListProps = {
  selectedAsset?: AssetIdentifier;
  sceneName?: string;
};

const DETAIL_SEPARATOR = ' · ';

export function ThreeDAssetList({ selectedAsset, sceneName }: ThreeDAssetListProps) {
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
    plants,
    selectedPlant,
    isLoadingPlants,
    plantsError,
    choosePlant,
    findAsset,
  } = useThreeDAssetListViewModel(sceneName);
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
        <ThreeDPlantPicker
          plants={plants}
          selectedPlant={selectedPlant}
          isLoading={isLoadingPlants}
          hasError={plantsError !== null}
          onSelect={choosePlant}
        />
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
          {isSearching ? formatNoAssetMatchMessage(searchQuery) : ASSET_LIST_EMPTY_MESSAGE}
        </p>
      ) : null}
      {hasAssets ? (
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
            <li className="px-5 py-3">
              <ShowMoreButton
                label={SEE_MORE_ASSETS_LABEL}
                isLoading={isLoadingMore}
                onShowMore={seeMore}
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

type ThreeDPlantPickerProps = {
  plants: string[];
  selectedPlant: string;
  isLoading: boolean;
  hasError: boolean;
  onSelect: (plant: string) => void;
};

function getPlantPlaceholder(isLoading: boolean): string {
  return isLoading ? LOADING_PLANTS_MESSAGE : PLANTS_UNAVAILABLE_MESSAGE;
}

function ThreeDPlantPicker({
  plants,
  selectedPlant,
  isLoading,
  hasError,
  onSelect,
}: ThreeDPlantPickerProps) {
  const triggerId = useId();
  const isDisabled = isLoading || hasError;
  const placeholder = getPlantPlaceholder(isLoading);
  const options = [ALL_PLANTS_VALUE, ...plants];

  function getOptionLabel(option: unknown): string {
    if (option === ALL_PLANTS_VALUE) return ALL_PLANTS_LABEL;

    return typeof option === 'string' ? option : placeholder;
  }

  function handleValueChange(next: unknown): void {
    if (typeof next === 'string' && options.includes(next)) onSelect(next);
  }

  return (
    <div className="flex items-center gap-2">
      <Label htmlFor={triggerId} className="pb-0">
        {PLANT_PICKER_LABEL}
      </Label>
      <Select
        value={isDisabled ? '' : selectedPlant}
        disabled={isDisabled}
        onValueChange={handleValueChange}
      >
        <SelectTrigger id={triggerId} className="w-full">
          <SelectValue placeholder={placeholder}>{getOptionLabel}</SelectValue>
        </SelectTrigger>
        <SelectContent>
          {options.map((option) => (
            <SelectItem key={option} value={option}>
              {getOptionLabel(option)}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

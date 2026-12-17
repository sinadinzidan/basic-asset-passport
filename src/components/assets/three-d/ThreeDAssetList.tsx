import { Switch } from '@cognite/aura/components/switch';
import { useRef, type KeyboardEvent } from 'react';

import { ASSET_SEARCH_TRUNCATED_MESSAGE } from '../../../constants/assets';
import { ARROW_DOWN_KEY } from '../../../constants/keyboard';
import {
  ASSET_LIST_FAILED_TITLE,
  ASSET_LIST_LOADING_MESSAGE,
  ASSETS_PANEL_DESCRIPTION,
  ASSETS_PANEL_TITLE,
  CONNECTION_HINT,
  REGISTER_SEARCH_LABEL,
  REGISTER_SEARCH_PLACEHOLDER,
  SEE_MORE_ASSETS_LABEL,
  THREE_D_ONLY_LABEL,
} from '../../../constants/threeD';
import { useThreeDAssetListViewModel } from '../../../hooks/assets/three-d/view-models/useThreeDAssetListViewModel';
import { getErrorReason } from '../../../lib/errorReason';
import { getInstanceKey } from '../../../lib/instanceKey';
import { getNextListIndex } from '../../../lib/listNavigation';
import type { AssetIdentifier } from '../../../types/asset';
import type { SceneAssetKeys } from '../../../types/scene';
import type { ThreeDAssetTree } from '../../../types/threeDAssetTree';
import { EmptyStateMessage, LoadingNotice, RetryAlert, ShowMoreButton } from '../../general';
import { AssetSearchField } from '../AssetSearchField';

import { ThreeDAssetNode } from './ThreeDAssetNode';
import { ThreeDAssetTreeContext } from './threeDAssetTreeContext';

type ThreeDAssetListProps = {
  selectedAsset?: AssetIdentifier;
  sceneName?: string;
  sceneAssets?: SceneAssetKeys;
};

export function ThreeDAssetList({ selectedAsset, sceneName, sceneAssets }: ThreeDAssetListProps) {
  const {
    assets,
    searchQuery,
    isSearchTruncated,
    isAssetListEmpty,
    emptyMessage,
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

  const hasAssets = !isPending && assets.length > 0;
  const tree: ThreeDAssetTree = {
    branches: isTree ? { isExpanded, onToggle: toggleAsset, childrenOf } : undefined,
    selectedKey: selectedAsset ? getInstanceKey(selectedAsset) : undefined,
    isPlantShown,
    onSelect: findAsset,
  };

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
          label={REGISTER_SEARCH_LABEL}
          placeholder={REGISTER_SEARCH_PLACEHOLDER}
        />
      </div>
      {isPending ? <LoadingNotice message={ASSET_LIST_LOADING_MESSAGE} /> : null}
      {isAssetListEmpty ? (
        <EmptyStateMessage title={emptyMessage} className="px-5 py-3" isCompact />
      ) : null}
      {hasAssets ? (
        <ThreeDAssetTreeContext.Provider value={tree}>
          <ul
            ref={listReference}
            onKeyDown={handleMoveInList}
            className="asset-tree min-h-0 flex-1 divide-y overflow-y-auto bg-muted-background/80"
          >
            {assets.map((asset) => (
              <ThreeDAssetNode key={getInstanceKey(asset)} asset={asset} />
            ))}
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
        </ThreeDAssetTreeContext.Provider>
      ) : null}
      {error ? (
        <div className="shrink-0">
          <RetryAlert
            title={ASSET_LIST_FAILED_TITLE}
            description={CONNECTION_HINT}
            reason={getErrorReason(error)}
            isRetrying={isFetching}
            onRetry={retry}
          />
        </div>
      ) : null}
      {!isPending && !error && isSearchTruncated ? (
        <p className="shrink-0 border-t border-default px-5 py-3 text-sm text-muted-foreground">
          {ASSET_SEARCH_TRUNCATED_MESSAGE}
        </p>
      ) : null}
    </section>
  );
}

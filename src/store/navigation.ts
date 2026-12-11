import { createStore, type StoreApi } from 'zustand/vanilla';

import { AppView } from '../enums/appView';
import { AssetTab } from '../enums/assetTab';
import { DEFAULT_NAVIGATION_STATE } from '../lib/navigationState';
import type { NavigationState, NavigationStore } from '../types/navigation';

type NavigationStoreOptions = {
  initialState?: NavigationState;
  onChange?: (navigationState: NavigationState) => void;
};

export function createNavigationStore({
  initialState = DEFAULT_NAVIGATION_STATE,
  onChange,
}: NavigationStoreOptions = {}): StoreApi<NavigationStore> {
  return createStore<NavigationStore>()((set, get) => {
    function update(patch: Partial<NavigationState>): void {
      const {
        timeseriesChart,
        searchQuery,
        site,
        assetTableCursors,
        isAssistantOpen,
        activeView,
        twinScene,
        twinRevisionId,
        twinNodeId,
        twinAssetSearch,
        isTwinGhost,
        threeDAsset,
        ...rest
      } = {
        ...get().navigationState,
        ...patch,
      };

      const navigationState: NavigationState = {
        ...rest,
        ...(searchQuery ? { searchQuery } : {}),
        ...(site ? { site } : {}),
        ...(timeseriesChart ? { timeseriesChart } : {}),
        ...(assetTableCursors && assetTableCursors.length > 0 ? { assetTableCursors } : {}),
        ...(isAssistantOpen ? { isAssistantOpen } : {}),
        ...(activeView === AppView.THREE_D ? { activeView } : {}),
        ...(twinScene ? { twinScene } : {}),
        ...(twinRevisionId !== undefined && twinNodeId !== undefined
          ? { twinRevisionId, twinNodeId }
          : {}),
        ...(twinAssetSearch ? { twinAssetSearch } : {}),
        ...(isTwinGhost ? { isTwinGhost } : {}),
        ...(threeDAsset ? { threeDAsset } : {}),
      };

      set({ navigationState });
      onChange?.(navigationState);
    }

    return {
      navigationState: initialState,
      actions: {
        changeSearchQuery: (searchQuery) => {
          if (searchQuery === (get().navigationState.searchQuery ?? '')) return;

          update({ searchQuery, assetTableCursors: undefined });
        },
        changeSite: (site) => {
          if (site === (get().navigationState.site ?? '')) return;

          update({ site, assetTableCursors: undefined });
        },
        goToNextAssetTablePage: (nextCursor) =>
          update({
            assetTableCursors: [...(get().navigationState.assetTableCursors ?? []), nextCursor],
          }),
        goToPreviousAssetTablePage: () =>
          update({
            assetTableCursors: (get().navigationState.assetTableCursors ?? []).slice(0, -1),
          }),
        goToFirstAssetTablePage: () => update({ assetTableCursors: undefined }),
        selectAsset: (assetIdentifier) =>
          update({
            selectedAsset: assetIdentifier,
            activeAssetTab: AssetTab.PROPERTIES,
            timeseriesChart: undefined,
          }),
        clearSelectedAsset: () => update({ selectedAsset: null, timeseriesChart: undefined }),
        changeAssetTab: (activeAssetTab) => update({ activeAssetTab, timeseriesChart: undefined }),
        changeTimeseriesChart: (timeseriesChart) =>
          update({ timeseriesChart: timeseriesChart ?? undefined }),
        changeAssistantOpen: (isOpen) => {
          if (isOpen === Boolean(get().navigationState.isAssistantOpen)) return;

          update({ isAssistantOpen: isOpen });
        },
        changeAppView: (activeView) => {
          const { navigationState } = get();

          if (
            activeView === (navigationState.activeView ?? AppView.ASSETS) &&
            !navigationState.threeDAsset
          ) {
            return;
          }

          update({ activeView, threeDAsset: undefined });
        },
        changeTwinScene: (twinScene) => {
          if (twinScene === (get().navigationState.twinScene ?? '')) return;

          update({
            twinScene,
            twinRevisionId: undefined,
            twinNodeId: undefined,
            twinAssetSearch: undefined,
          });
        },
        changeTwinPick: (pick) => {
          const { twinRevisionId, twinNodeId } = get().navigationState;

          if (pick?.revisionId === twinRevisionId && pick?.nodeId === twinNodeId) return;

          update({ twinRevisionId: pick?.revisionId, twinNodeId: pick?.nodeId });
        },
        changeTwinAssetSearch: (twinAssetSearch) => {
          if (twinAssetSearch === (get().navigationState.twinAssetSearch ?? '')) return;

          update({ twinAssetSearch });
        },
        changeTwinGhost: (isGhost) => {
          if (isGhost === Boolean(get().navigationState.isTwinGhost)) return;

          update({ isTwinGhost: isGhost });
        },
        showAssetInThreeD: (assetIdentifier) =>
          update({
            activeView: AppView.THREE_D,
            threeDAsset: assetIdentifier,
            twinRevisionId: undefined,
            twinNodeId: undefined,
            twinAssetSearch: undefined,
          }),
        resolveThreeDAsset: (pick) =>
          update({
            threeDAsset: undefined,
            ...(pick ? { twinRevisionId: pick.revisionId, twinNodeId: pick.nodeId } : {}),
          }),
      },
    };
  });
}

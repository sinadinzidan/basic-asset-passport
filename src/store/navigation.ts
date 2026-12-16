import { createStore, type StoreApi } from 'zustand/vanilla';

import { AssetsView, DEFAULT_ASSETS_VIEW } from '../enums/assetsView';
import { AssetTab } from '../enums/assetTab';
import { TwinCanvas } from '../enums/twinCanvas';
import { getInstanceKey } from '../lib/instanceKey';
import { DEFAULT_NAVIGATION_STATE } from '../lib/navigationState';
import type { NavigationState, NavigationStore, TwinCanvasDiagram } from '../types/navigation';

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
        assetTableCursors,
        isAssistantOpen,
        assetsView,
        twinScene,
        twinRevisionId,
        twinNodeId,
        twinExpandedAssets,
        isTwinGhost,
        isTwinThreeDOnly,
        twinCanvas,
        twinCanvasDiagrams,
        threeDAsset,
        twinDiagram,
        ...rest
      } = {
        ...get().navigationState,
        ...patch,
      };

      const navigationState: NavigationState = {
        ...rest,
        ...(searchQuery ? { searchQuery } : {}),
        ...(timeseriesChart ? { timeseriesChart } : {}),
        ...(assetTableCursors && assetTableCursors.length > 0 ? { assetTableCursors } : {}),
        ...(isAssistantOpen ? { isAssistantOpen } : {}),
        ...(assetsView === AssetsView.THREE_D ? { assetsView } : {}),
        ...(twinScene ? { twinScene } : {}),
        ...(twinRevisionId !== undefined && twinNodeId !== undefined
          ? { twinRevisionId, twinNodeId }
          : {}),
        ...(twinExpandedAssets && twinExpandedAssets.length > 0 ? { twinExpandedAssets } : {}),
        ...(isTwinGhost ? { isTwinGhost } : {}),
        ...(isTwinThreeDOnly ? { isTwinThreeDOnly } : {}),
        ...(twinCanvas === TwinCanvas.PID ? { twinCanvas } : {}),
        ...(twinCanvasDiagrams && twinCanvasDiagrams.length > 0 ? { twinCanvasDiagrams } : {}),
        ...(threeDAsset ? { threeDAsset } : {}),
        ...(twinDiagram ? { twinDiagram } : {}),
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
            twinDiagram: undefined,
          }),
        clearSelectedAsset: () => update({ selectedAsset: null, timeseriesChart: undefined }),
        changeAssetTab: (activeAssetTab) => update({ activeAssetTab, timeseriesChart: undefined }),
        changeTimeseriesChart: (timeseriesChart) =>
          update({
            timeseriesChart: timeseriesChart ?? undefined,
            ...(timeseriesChart ? { twinDiagram: undefined } : {}),
          }),
        changeAssistantOpen: (isOpen) => {
          if (isOpen === Boolean(get().navigationState.isAssistantOpen)) return;

          update({ isAssistantOpen: isOpen });
        },
        changeAssetsView: (assetsView) => {
          const { navigationState } = get();

          if (
            assetsView === (navigationState.assetsView ?? DEFAULT_ASSETS_VIEW) &&
            !navigationState.threeDAsset
          ) {
            return;
          }

          update({
            assetsView,
            threeDAsset: undefined,
            timeseriesChart: undefined,
            twinDiagram: undefined,
          });
        },
        changeTwinScene: (twinScene) => {
          if (twinScene === (get().navigationState.twinScene ?? '')) return;

          update({
            twinScene,
            twinRevisionId: undefined,
            twinNodeId: undefined,
            twinExpandedAssets: undefined,
            timeseriesChart: undefined,
            twinDiagram: undefined,
          });
        },
        changeTwinPick: (pick) => {
          const { twinRevisionId, twinNodeId } = get().navigationState;

          if (pick?.revisionId === twinRevisionId && pick?.nodeId === twinNodeId) return;

          update({
            twinRevisionId: pick?.revisionId,
            twinNodeId: pick?.nodeId,
            timeseriesChart: undefined,
            twinDiagram: undefined,
          });
        },
        toggleTwinAsset: (instanceKey) => {
          const expanded = get().navigationState.twinExpandedAssets ?? [];

          update({
            twinExpandedAssets: expanded.includes(instanceKey)
              ? expanded.filter((key) => key !== instanceKey)
              : [...expanded, instanceKey],
          });
        },
        changeTwinGhost: (isGhost) => {
          if (isGhost === Boolean(get().navigationState.isTwinGhost)) return;

          update({ isTwinGhost: isGhost });
        },
        changeTwinThreeDOnly: (isThreeDOnly) => {
          if (isThreeDOnly === Boolean(get().navigationState.isTwinThreeDOnly)) return;

          update({ isTwinThreeDOnly: isThreeDOnly });
        },
        changeTwinCanvas: (twinCanvas) => {
          if (twinCanvas === (get().navigationState.twinCanvas ?? TwinCanvas.THREE_D)) return;

          update({ twinCanvas });
        },
        addTwinCanvasDiagrams: (diagrams) => {
          const current = get().navigationState.twinCanvasDiagrams ?? [];
          const next = mergeCanvasDiagrams(current, diagrams);

          if (JSON.stringify(next) === JSON.stringify(current)) return;

          update({ twinCanvasDiagrams: next });
        },
        removeTwinCanvasDiagram: (diagram) =>
          update({
            twinCanvasDiagrams: (get().navigationState.twinCanvasDiagrams ?? []).filter(
              (known) => getInstanceKey(known) !== getInstanceKey(diagram),
            ),
          }),
        clearTwinCanvasDiagrams: () => update({ twinCanvasDiagrams: undefined }),
        showAssetInThreeD: (assetIdentifier) =>
          update({
            selectedAsset: null,
            timeseriesChart: undefined,
            twinDiagram: undefined,
            assetsView: AssetsView.THREE_D,
            threeDAsset: assetIdentifier,
            twinRevisionId: undefined,
            twinNodeId: undefined,
          }),
        findAssetInThreeD: (assetIdentifier) =>
          update({
            timeseriesChart: undefined,
            twinDiagram: undefined,
            threeDAsset: assetIdentifier,
            twinRevisionId: undefined,
            twinNodeId: undefined,
          }),
        resolveThreeDAsset: (pick) =>
          update({
            threeDAsset: undefined,
            ...(pick ? { twinRevisionId: pick.revisionId, twinNodeId: pick.nodeId } : {}),
          }),
        changeTwinDiagram: (twinDiagram) =>
          update({
            twinDiagram: twinDiagram ?? undefined,
            ...(twinDiagram ? { timeseriesChart: undefined } : {}),
          }),
      },
    };
  });
}

function mergeCanvasDiagrams(
  current: TwinCanvasDiagram[],
  added: TwinCanvasDiagram[],
): TwinCanvasDiagram[] {
  const merged = new Map(current.map((diagram) => [getInstanceKey(diagram), diagram]));

  added.forEach((diagram) => {
    const key = getInstanceKey(diagram);
    const known = merged.get(key);

    const pages = [...new Set([...(known?.pages ?? []), ...diagram.pages])].sort(
      (left, right) => left - right,
    );

    merged.set(key, { space: diagram.space, externalId: diagram.externalId, pages });
  });

  return [...merged.values()];
}

import { AppView } from '../enums/appView';
import { AssetTab } from '../enums/assetTab';
import { NavigationStateSchema } from '../schemas/navigation';
import type { NavigationState } from '../types/navigation';

export const DEFAULT_NAVIGATION_STATE: NavigationState = {
  selectedAsset: null,
  activeAssetTab: AssetTab.PROPERTIES,
};

export function parseNavigationState(initialState: string | undefined): NavigationState {
  if (!initialState) return DEFAULT_NAVIGATION_STATE;

  const parsed = NavigationStateSchema.safeParse(readJson(initialState));

  if (!parsed.success) return DEFAULT_NAVIGATION_STATE;

  const {
    selectedAsset,
    activeAssetTab,
    searchQuery,
    site,
    assetTableCursors,
    timeseriesChart,
    activeView,
    twinScene,
    twinRevisionId,
    twinNodeId,
    twinAssetSearch,
    threeDAsset,
  } = parsed.data;

  const isThreeDShown = activeView === AppView.THREE_D;

  return {
    selectedAsset,
    activeAssetTab,
    ...(searchQuery ? { searchQuery } : {}),
    ...(site ? { site } : {}),
    ...(selectedAsset && timeseriesChart ? { timeseriesChart } : {}),
    ...(!searchQuery && assetTableCursors.length > 0 ? { assetTableCursors } : {}),
    ...(parsed.data.isAssistantOpen ? { isAssistantOpen: true } : {}),
    ...(isThreeDShown ? { activeView } : {}),
    ...(twinScene ? { twinScene } : {}),
    ...(twinRevisionId !== undefined && twinNodeId !== undefined
      ? { twinRevisionId, twinNodeId }
      : {}),
    ...(twinAssetSearch ? { twinAssetSearch } : {}),
    ...(parsed.data.isTwinGhost ? { isTwinGhost: true } : {}),
    ...(isThreeDShown && threeDAsset ? { threeDAsset } : {}),
  };
}

function readJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

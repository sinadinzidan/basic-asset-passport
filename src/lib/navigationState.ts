import { AssetsView, DEFAULT_ASSETS_VIEW } from '../enums/assetsView';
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
    assetTableCursors,
    timeseriesChart,
    assetsView,
    twinScene,
    twinRevisionId,
    twinNodeId,
    twinExpandedAssets,
    threeDAsset,
    twinDiagram,
  } = parsed.data;

  const hasThreeDPick =
    isThreeDView(assetsView) && twinRevisionId !== undefined && twinNodeId !== undefined;

  const isFindingAsset = isThreeDView(assetsView) && !selectedAsset && threeDAsset !== undefined;

  return compactNavigationState({
    selectedAsset,
    activeAssetTab,
    searchQuery,
    timeseriesChart: selectedAsset || hasThreeDPick ? timeseriesChart : undefined,
    assetTableCursors: searchQuery ? undefined : assetTableCursors,
    isAssistantOpen: parsed.data.isAssistantOpen,
    assetsView,
    twinScene,
    twinRevisionId,
    twinNodeId,
    twinExpandedAssets,
    isTwinGhost: parsed.data.isTwinGhost,
    isTwinThreeDOnly: parsed.data.isTwinThreeDOnly,
    isTwinCriticalityHidden: parsed.data.isTwinCriticalityHidden,
    threeDAsset: isFindingAsset ? threeDAsset : undefined,
    twinDiagram: (hasThreeDPick || isFindingAsset) && !selectedAsset ? twinDiagram : undefined,
  });
}

export function compactNavigationState({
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
  isTwinCriticalityHidden,
  threeDAsset,
  twinDiagram,
  ...rest
}: NavigationState): NavigationState {
  return {
    ...rest,
    ...(searchQuery ? { searchQuery } : {}),
    ...(timeseriesChart ? { timeseriesChart } : {}),
    ...(assetTableCursors && assetTableCursors.length > 0 ? { assetTableCursors } : {}),
    ...(isAssistantOpen ? { isAssistantOpen } : {}),
    ...(isThreeDView(assetsView) ? { assetsView } : {}),
    ...(twinScene ? { twinScene } : {}),
    ...(twinRevisionId !== undefined && twinNodeId !== undefined
      ? { twinRevisionId, twinNodeId }
      : {}),
    ...(twinExpandedAssets && twinExpandedAssets.length > 0 ? { twinExpandedAssets } : {}),
    ...(isTwinGhost ? { isTwinGhost } : {}),
    ...(isTwinThreeDOnly ? { isTwinThreeDOnly } : {}),
    ...(isTwinCriticalityHidden ? { isTwinCriticalityHidden } : {}),
    ...(threeDAsset ? { threeDAsset } : {}),
    ...(twinDiagram ? { twinDiagram } : {}),
  };
}

function readJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isThreeDView(assetsView: AssetsView | undefined): boolean {
  return (assetsView ?? DEFAULT_ASSETS_VIEW) !== AssetsView.LIST;
}

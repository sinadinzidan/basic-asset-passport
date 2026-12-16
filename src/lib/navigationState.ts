import { AssetsView, DEFAULT_ASSETS_VIEW } from '../enums/assetsView';
import { AssetTab } from '../enums/assetTab';
import { TwinCanvas } from '../enums/twinCanvas';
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
    twinCanvasDiagrams,
    threeDAsset,
    twinDiagram,
  } = parsed.data;

  const hasThreeDPick =
    assetsView === AssetsView.THREE_D && twinRevisionId !== undefined && twinNodeId !== undefined;

  const isFindingAsset =
    (assetsView ?? DEFAULT_ASSETS_VIEW) === AssetsView.THREE_D && !selectedAsset && threeDAsset;

  return {
    selectedAsset,
    activeAssetTab,
    ...(searchQuery ? { searchQuery } : {}),
    ...(timeseriesChart && (selectedAsset || hasThreeDPick) ? { timeseriesChart } : {}),
    ...(!searchQuery && assetTableCursors.length > 0 ? { assetTableCursors } : {}),
    ...(parsed.data.isAssistantOpen ? { isAssistantOpen: true } : {}),
    ...(assetsView === AssetsView.THREE_D ? { assetsView } : {}),
    ...(twinScene ? { twinScene } : {}),
    ...(twinRevisionId !== undefined && twinNodeId !== undefined
      ? { twinRevisionId, twinNodeId }
      : {}),
    ...(twinExpandedAssets.length > 0 ? { twinExpandedAssets } : {}),
    ...(parsed.data.isTwinGhost ? { isTwinGhost: true } : {}),
    ...(parsed.data.isTwinThreeDOnly ? { isTwinThreeDOnly: true } : {}),
    ...(parsed.data.twinCanvas === TwinCanvas.PID ? { twinCanvas: TwinCanvas.PID } : {}),
    ...(twinCanvasDiagrams.length > 0 ? { twinCanvasDiagrams } : {}),
    ...(isFindingAsset ? { threeDAsset } : {}),
    ...(twinDiagram && (hasThreeDPick || isFindingAsset) && !selectedAsset ? { twinDiagram } : {}),
  };
}

function readJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

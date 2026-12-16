import type { AssetsView } from '../enums/assetsView';
import type { AssetTab } from '../enums/assetTab';
import type { TwinCanvas } from '../enums/twinCanvas';

import type { AssetIdentifier, TimeseriesChartOptions } from './asset';

export type NavigationState = {
  selectedAsset: AssetIdentifier | null;
  activeAssetTab: AssetTab;
  searchQuery?: string;
  timeseriesChart?: TimeseriesChartOptions;
  assetTableCursors?: string[];
  isAssistantOpen?: boolean;
  assetsView?: AssetsView;
  twinScene?: string;
  twinRevisionId?: number;
  twinNodeId?: number;
  twinExpandedAssets?: string[];
  isTwinGhost?: boolean;
  isTwinThreeDOnly?: boolean;
  twinCanvas?: TwinCanvas;
  twinCanvasDiagrams?: TwinCanvasDiagram[];
  threeDAsset?: AssetIdentifier;
  twinDiagram?: TwinDiagramSelection;
};

export type TwinDiagramSelection = AssetIdentifier & { page: number };

export type TwinCanvasDiagram = AssetIdentifier & { pages: number[] };

export type TwinPickSelection = { revisionId: number; nodeId: number };

type NavigationActions = {
  changeSearchQuery: (searchQuery: string) => void;
  goToNextAssetTablePage: (nextCursor: string) => void;
  goToPreviousAssetTablePage: () => void;
  goToFirstAssetTablePage: () => void;
  selectAsset: (assetIdentifier: AssetIdentifier) => void;
  clearSelectedAsset: () => void;
  changeAssetTab: (activeAssetTab: AssetTab) => void;
  changeTimeseriesChart: (timeseriesChart: TimeseriesChartOptions | null) => void;
  changeAssistantOpen: (isOpen: boolean) => void;
  changeAssetsView: (assetsView: AssetsView) => void;
  changeTwinScene: (twinScene: string) => void;
  changeTwinPick: (pick: TwinPickSelection | null) => void;
  toggleTwinAsset: (instanceKey: string) => void;
  changeTwinGhost: (isGhost: boolean) => void;
  changeTwinThreeDOnly: (isThreeDOnly: boolean) => void;
  changeTwinCanvas: (twinCanvas: TwinCanvas) => void;
  addTwinCanvasDiagrams: (diagrams: TwinCanvasDiagram[]) => void;
  removeTwinCanvasDiagram: (diagram: AssetIdentifier) => void;
  clearTwinCanvasDiagrams: () => void;
  showAssetInThreeD: (assetIdentifier: AssetIdentifier) => void;
  findAssetInThreeD: (assetIdentifier: AssetIdentifier) => void;
  resolveThreeDAsset: (pick: TwinPickSelection | null) => void;
  changeTwinDiagram: (twinDiagram: TwinDiagramSelection | null) => void;
};

export type NavigationStore = {
  navigationState: NavigationState;
  actions: NavigationActions;
};

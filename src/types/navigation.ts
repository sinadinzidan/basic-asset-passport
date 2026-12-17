import type { AssetsView } from '../enums/assetsView';
import type { AssetTab } from '../enums/assetTab';

import type { AssetIdentifier, TimeseriesChartOptions } from './asset';
import type { TwinNodeSelection } from './scene';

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
  isTwinCriticalityHidden?: boolean;
  threeDAsset?: AssetIdentifier;
  twinDiagram?: TwinDiagramSelection;
};

type TwinDiagramSelection = AssetIdentifier & { page: number };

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
  changeTwinPick: (pick: TwinNodeSelection | null) => void;
  toggleTwinAsset: (instanceKey: string) => void;
  changeTwinGhost: (isGhost: boolean) => void;
  changeTwinThreeDOnly: (isThreeDOnly: boolean) => void;
  changeTwinCriticalityHidden: (isHidden: boolean) => void;
  showAssetInThreeD: (assetIdentifier: AssetIdentifier) => void;
  findAssetInThreeD: (assetIdentifier: AssetIdentifier) => void;
  resolveThreeDAsset: (pick: TwinNodeSelection | null) => void;
  changeTwinDiagram: (twinDiagram: TwinDiagramSelection | null) => void;
};

export type NavigationStore = {
  navigationState: NavigationState;
  actions: NavigationActions;
};

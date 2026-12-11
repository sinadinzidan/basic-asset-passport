import type { AppView } from '../enums/appView';
import type { AssetTab } from '../enums/assetTab';

import type { AssetIdentifier, TimeseriesChartOptions } from './asset';

export type NavigationState = {
  selectedAsset: AssetIdentifier | null;
  activeAssetTab: AssetTab;
  searchQuery?: string;
  site?: string;
  timeseriesChart?: TimeseriesChartOptions;
  assetTableCursors?: string[];
  isAssistantOpen?: boolean;
  activeView?: AppView;
  twinScene?: string;
  twinRevisionId?: number;
  twinNodeId?: number;
  twinAssetSearch?: string;
  isTwinGhost?: boolean;
  threeDAsset?: AssetIdentifier;
};

export type TwinPickSelection = { revisionId: number; nodeId: number };

type NavigationActions = {
  changeSearchQuery: (searchQuery: string) => void;
  changeSite: (site: string) => void;
  goToNextAssetTablePage: (nextCursor: string) => void;
  goToPreviousAssetTablePage: () => void;
  goToFirstAssetTablePage: () => void;
  selectAsset: (assetIdentifier: AssetIdentifier) => void;
  clearSelectedAsset: () => void;
  changeAssetTab: (activeAssetTab: AssetTab) => void;
  changeTimeseriesChart: (timeseriesChart: TimeseriesChartOptions | null) => void;
  changeAssistantOpen: (isOpen: boolean) => void;
  changeAppView: (activeView: AppView) => void;
  changeTwinScene: (twinScene: string) => void;
  changeTwinPick: (pick: TwinPickSelection | null) => void;
  changeTwinAssetSearch: (twinAssetSearch: string) => void;
  changeTwinGhost: (isGhost: boolean) => void;
  showAssetInThreeD: (assetIdentifier: AssetIdentifier) => void;
  resolveThreeDAsset: (pick: TwinPickSelection | null) => void;
};

export type NavigationStore = {
  navigationState: NavigationState;
  actions: NavigationActions;
};

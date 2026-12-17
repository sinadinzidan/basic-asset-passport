import type { AssetIdentifier, AssetListItem } from './asset';

export type ThreeDAssetChildRowsState = {
  children: AssetListItem[];
  isChildListEmpty: boolean;
  canSeeMore: boolean;
  isLoadingMore: boolean;
  error: Error | null | undefined;
  isFetching: boolean;
  isPending: boolean;
  seeMore: () => void;
  retry: () => void;
};

export type ThreeDAssetTreeBranches = {
  isExpanded: (asset: AssetIdentifier) => boolean;
  onToggle: (asset: AssetIdentifier) => void;
  childrenOf?: (asset: AssetIdentifier) => AssetListItem[];
};

export type ThreeDAssetTree = {
  branches?: ThreeDAssetTreeBranches;
  selectedKey?: string;
  isPlantShown: boolean;
  onSelect: (asset: AssetListItem) => void;
};

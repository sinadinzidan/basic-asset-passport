export type TwinModelReference = {
  modelId: number;
  revisionId: number;
};

export type TwinAssetMapping = {
  assetKey: string;
  nodeId: number;
  treeIndex: number;
  subtreeSize: number;
};

export type TwinAssetRecord = {
  key: string;
  name: string;
  description?: string;
  metadata?: Record<string, string>;
};

export type TwinAssetFact = {
  key: string;
  value: string;
};

export type TwinAsset = {
  assetKey: string;
  name: string;
  description?: string;
  metadata: TwinAssetFact[];
  nodeId: number;
  treeIndex: number;
  subtreeSize: number;
  mappedNodeCount: number;
};

export type TwinContext = {
  assets: TwinAsset[];
  mappings: TwinAssetMapping[];
};

export type TwinPick = {
  revisionId: number;
  nodeId: number;
  treeIndex: number;
};

export type TwinHoverTarget = { revisionId: number; from: number; count: number; label: string };

export type CriticalityPinAnchor = { key: string; revisionId: number; nodeId: number };

export type CriticalityPin = CriticalityPinAnchor & {
  assetKey: string;
  treeIndex: number;
  name: string;
  criticality: string;
};

export type TwinCriticalityControls = {
  pins: CriticalityPin[];
  isShown: boolean;
  onToggle: () => void;
  onPick: (pin: CriticalityPin) => void;
};

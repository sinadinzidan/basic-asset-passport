export type TwinModelReference = {
  modelId: number;
  revisionId: number;
};

export type CdfBox = {
  min: number[];
  max: number[];
};

export type TwinAssetMapping = {
  assetKey: string;
  nodeId: number;
  treeIndex: number;
  subtreeSize: number;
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

export type TwinNodeProperty = {
  category: string;
  key: string;
  value: string;
};

export type TwinNodeDetails = {
  nodeId: number;
  treeIndex: number;
  name: string;
  depth: number;
  subtreeSize: number;
  box?: CdfBox;
  properties: TwinNodeProperty[];
};

export type TwinPick = {
  revisionId: number;
  nodeId: number;
  treeIndex: number;
};

export type TwinHoverTarget = { revisionId: number; from: number; count: number; label: string };

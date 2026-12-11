import type {
  ListOfSpaceExternalIdsRequestWithTyping,
  Node3D,
  NodeOrEdge,
  NodeOrEdgeListRequestV3,
  QueryRequest,
} from '@cognite/sdk';

import type { QueryPage } from './queryPage';
import type { FrameScheduler, TwinViewerPort } from './twinViewer';

export type ViewIdentifier = { space: string; externalId: string; version: string };

export type AutoPaged<Item> = { autoPagingToArray(options?: { limit?: number }): Promise<Item[]> };

export type AssetMapping = {
  nodeId: number;
  treeIndex?: number;
  subtreeSize?: number;
  assetInstanceId?: unknown;
};

export type AssetMappingScope = { limit: number; getDmsInstances: boolean };

export type ThreeDContextType = {
  project: string;
  views: {
    retrieve(items: ViewIdentifier[]): Promise<{ items: { externalId: string }[] }>;
  };
  instances: {
    list(request: NodeOrEdgeListRequestV3): Promise<{ items: NodeOrEdge[]; nextCursor?: string }>;
    query(request: QueryRequest): Promise<QueryPage>;
    retrieve(request: ListOfSpaceExternalIdsRequestWithTyping): Promise<{ items: NodeOrEdge[] }>;
  };
  revisions3D: {
    retrieve3DNodes(modelId: number, revisionId: number, ids: { id: number }[]): Promise<Node3D[]>;
  };
  assetMappings3D: {
    list(modelId: number, revisionId: number, scope: AssetMappingScope): AutoPaged<AssetMapping>;
  };
  createViewer: (container: HTMLElement) => Promise<TwinViewerPort>;
  frames: FrameScheduler;
};

export type SceneClient = Pick<ThreeDContextType, 'views'> & {
  instances: Pick<ThreeDContextType['instances'], 'query'>;
};

export type ThreeDClient = Pick<ThreeDContextType, 'revisions3D' | 'assetMappings3D' | 'instances'>;

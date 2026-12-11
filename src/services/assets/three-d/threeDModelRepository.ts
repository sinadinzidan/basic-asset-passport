import type {
  ContainerReference,
  Node3D,
  NodeOrEdge,
  QueryRequest,
  ViewReference,
} from '@cognite/sdk';

import { CDM } from '../../../config/cdm';
import {
  ALIASES_FACT_KEY,
  FACT_LIST_SEPARATOR,
  TAGS_FACT_KEY,
  TWIN,
} from '../../../constants/threeD';
import { getInstanceKey } from '../../../lib/instanceKey';
import { buildTwinAssets, type TwinAssetRecord } from '../../../lib/twin/twinRules';
import {
  CadNodePropertiesSchema,
  DescribablePropertiesSchema,
  InstanceReferenceSchema,
  LinkedAssetPropertiesSchema,
  type DescribableProperties,
} from '../../../schemas/twin';
import type { AssetMapping, ThreeDClient } from '../../../types/threeDContext';
import type {
  TwinAssetMapping,
  TwinContext,
  TwinModelReference,
  TwinNodeDetails,
  TwinNodeProperty,
} from '../../../types/twin';

export interface ThreeDModelRepository {
  loadContext(reference: TwinModelReference): Promise<TwinContext>;
  getNode(reference: TwinModelReference, nodeId: number): Promise<TwinNodeDetails | undefined>;
}

type InstanceReference = { space: string; externalId: string };

type CadNodeLink = { nodeId: number; treeIndex: number; subtreeSize: number; objectKey: string };

type MappedLink = {
  nodeId: number;
  treeIndex: number;
  subtreeSize: number;
  asset: InstanceReference;
};

type RevisionLinks = { cadNodes: NodeOrEdge[]; assets: NodeOrEdge[] };

const cdmView = (externalId: string): ViewReference => ({
  type: 'view',
  space: CDM.space,
  externalId,
  version: CDM.version,
});

const cdm3DContainer = (externalId: string): ContainerReference => ({
  type: 'container',
  space: CDM.containerSpace,
  externalId,
});

const CAD_NODE_VIEW = cdmView(CDM.views.cadNode);
const ASSET_VIEW = cdmView(CDM.views.asset);
const DESCRIBABLE_VIEW = cdmView(CDM.views.describable);
const CAD_NODE_CONTAINER = cdm3DContainer(CDM.containers.cadNode);
const OBJECT_3D_CONTAINER = cdm3DContainer(CDM.containers.object3D);

const CAD_NODE_PROPERTIES = Object.values(CDM.properties.cadNode);

const ASSET_PROPERTIES = Object.values(CDM.properties.asset);

const viewProperty = (view: ViewReference, property: string): string[] => [
  view.space,
  `${view.externalId}/${view.version}`,
  property,
];

const readView = (instance: NodeOrEdge, view: ViewReference): unknown =>
  instance.properties?.[view.space]?.[`${view.externalId}/${view.version}`];

const buildLinkQuery = (
  revision: InstanceReference,
  cursors: Record<string, string> | undefined,
): QueryRequest => ({
  with: {
    cadNodes: {
      nodes: {
        filter: {
          and: [
            { hasData: [CAD_NODE_CONTAINER] },
            {
              containsAny: {
                property: viewProperty(CAD_NODE_VIEW, CDM.properties.cadNode.revisions),
                values: [revision],
              },
            },
          ],
        },
      },
      limit: TWIN.QUERY_PAGE_LIMIT,
    },
    objects: {
      nodes: {
        from: 'cadNodes',
        through: { source: CAD_NODE_VIEW, identifier: CDM.properties.cadNode.object3D },
        direction: 'outwards',
        filter: { hasData: [OBJECT_3D_CONTAINER] },
      },
      limit: TWIN.QUERY_PAGE_LIMIT,
    },
    assets: {
      nodes: {
        from: 'objects',
        through: { source: ASSET_VIEW, identifier: CDM.properties.asset.object3D },
        direction: 'inwards',
        filter: { hasData: [ASSET_VIEW] },
      },
      limit: TWIN.QUERY_PAGE_LIMIT,
    },
  },
  select: {
    cadNodes: { sources: [{ source: CAD_NODE_VIEW, properties: CAD_NODE_PROPERTIES }] },
    assets: { sources: [{ source: ASSET_VIEW, properties: ASSET_PROPERTIES }] },
  },
  cursors,
});

const toCursors = (
  cursors: Partial<Record<string, string>>,
): Record<string, string> | undefined => {
  const entries = Object.entries(cursors).filter(
    (entry): entry is [string, string] => entry[1] !== undefined,
  );

  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
};

const nextPageCursor = (
  items: NodeOrEdge[] | undefined,
  cursor: string | undefined,
): string | undefined => ((items?.length ?? 0) < TWIN.QUERY_PAGE_LIMIT ? undefined : cursor);

const toCadNodeLink = (
  instance: NodeOrEdge,
  revision: InstanceReference,
): CadNodeLink | undefined => {
  const parsed = CadNodePropertiesSchema.safeParse(readView(instance, CAD_NODE_VIEW));

  if (!parsed.success) {
    return undefined;
  }

  const { object3D, cadNodeReference, revisions, treeIndexes, subTreeSizes } = parsed.data;

  const position = revisions.findIndex(
    (entry) => entry?.space === revision.space && entry.externalId === revision.externalId,
  );

  if (position < 0) {
    return undefined;
  }

  const treeIndex: number | undefined = treeIndexes[position];
  const subtreeSize: number | undefined = subTreeSizes[position];

  if (treeIndex === undefined || subtreeSize === undefined) {
    return undefined;
  }

  return { nodeId: cadNodeReference, treeIndex, subtreeSize, objectKey: getInstanceKey(object3D) };
};

const toAssetRecord = (
  instance: InstanceReference,
  { name, description, tags, aliases }: DescribableProperties,
): TwinAssetRecord => {
  const metadata: Record<string, string> = {};

  if (tags.length > 0) {
    metadata[TAGS_FACT_KEY] = tags.join(FACT_LIST_SEPARATOR);
  }

  if (aliases.length > 0) {
    metadata[ALIASES_FACT_KEY] = aliases.join(FACT_LIST_SEPARATOR);
  }

  return {
    key: getInstanceKey(instance),
    name: name ?? instance.externalId,
    description,
    metadata,
  };
};

const toDataModelAsset = (
  instance: NodeOrEdge,
): { record: TwinAssetRecord; objectKey: string } | undefined => {
  const parsed = LinkedAssetPropertiesSchema.safeParse(readView(instance, ASSET_VIEW));

  return parsed.success
    ? {
        record: toAssetRecord(instance, parsed.data),
        objectKey: getInstanceKey(parsed.data.object3D),
      }
    : undefined;
};

const toMappedLink = ({
  nodeId,
  treeIndex,
  subtreeSize,
  assetInstanceId,
}: AssetMapping): MappedLink | undefined => {
  const asset = InstanceReferenceSchema.safeParse(assetInstanceId);

  return asset.success && treeIndex !== undefined && subtreeSize !== undefined
    ? { nodeId, treeIndex, subtreeSize, asset: asset.data }
    : undefined;
};

const isDmsOnlyError = (error: unknown): boolean =>
  error instanceof Error && TWIN.DMS_ONLY_ERROR.test(error.message);

const inBatches = <Item>(items: Item[], size: number): Item[][] =>
  Array.from({ length: Math.ceil(items.length / size) }, (_entry, index) =>
    items.slice(index * size, (index + 1) * size),
  );

const linkAssets = (
  { cadNodes, assets }: RevisionLinks,
  revision: InstanceReference,
): TwinContext => {
  const linksByObject = new Map<string, CadNodeLink[]>();

  for (const cadNode of cadNodes) {
    const link = toCadNodeLink(cadNode, revision);

    if (link) {
      const links = linksByObject.get(link.objectKey);

      if (links) {
        links.push(link);
      } else {
        linksByObject.set(link.objectKey, [link]);
      }
    }
  }

  const records: TwinAssetRecord[] = [];
  const mappings: TwinAssetMapping[] = [];

  for (const asset of assets) {
    const linkedAsset = toDataModelAsset(asset);
    const links = linkedAsset && linksByObject.get(linkedAsset.objectKey);

    if (linkedAsset && links) {
      records.push(linkedAsset.record);

      mappings.push(
        ...links.map(({ nodeId, treeIndex, subtreeSize }) => ({
          assetKey: linkedAsset.record.key,
          nodeId,
          treeIndex,
          subtreeSize,
        })),
      );
    }
  }

  return { assets: buildTwinAssets(mappings, records), mappings };
};

const toProperties = (node: Node3D): TwinNodeProperty[] =>
  Object.entries(node.properties ?? {}).flatMap(([category, values]) =>
    Object.entries(values).map(([key, value]) => ({ category, key, value })),
  );

const NOTHING_CONTEXTUALIZED: TwinContext = { assets: [], mappings: [] };

class CdfThreeDModelRepository implements ThreeDModelRepository {
  private readonly client: ThreeDClient;
  private isDataModelingOnly = false;

  constructor(client: ThreeDClient) {
    this.client = client;
  }

  async loadContext(reference: TwinModelReference): Promise<TwinContext> {
    const assetMappings = await this.readAssetMappings(reference);

    if (assetMappings) {
      return this.linkMappedAssets(assetMappings);
    }

    const revision = await this.findRevision(reference.revisionId);

    if (!revision) {
      return NOTHING_CONTEXTUALIZED;
    }

    return linkAssets(await this.readLinks(revision), revision);
  }

  private async readAssetMappings({
    modelId,
    revisionId,
  }: TwinModelReference): Promise<AssetMapping[] | undefined> {
    if (this.isDataModelingOnly) {
      return undefined;
    }

    try {
      return await this.client.assetMappings3D
        .list(modelId, revisionId, { limit: TWIN.MAPPING_PAGE_LIMIT, getDmsInstances: true })
        .autoPagingToArray({ limit: TWIN.MAPPING_LIMIT });
    } catch (error) {
      if (!isDmsOnlyError(error)) {
        throw error;
      }

      this.isDataModelingOnly = true;

      return undefined;
    }
  }

  private async linkMappedAssets(assetMappings: AssetMapping[]): Promise<TwinContext> {
    const links = assetMappings.map(toMappedLink).filter((link) => link !== undefined);

    if (links.length === 0) {
      return NOTHING_CONTEXTUALIZED;
    }

    const assets = new Map(links.map(({ asset }) => [getInstanceKey(asset), asset]));
    const records = await this.describe([...assets.values()]);
    const describedKeys = new Set(records.map((record) => record.key));

    const mappings = links
      .map(({ nodeId, treeIndex, subtreeSize, asset }) => ({
        assetKey: getInstanceKey(asset),
        nodeId,
        treeIndex,
        subtreeSize,
      }))
      .filter((mapping) => describedKeys.has(mapping.assetKey));

    return { assets: buildTwinAssets(mappings, records), mappings };
  }

  private async describe(assets: InstanceReference[]): Promise<TwinAssetRecord[]> {
    const records: TwinAssetRecord[] = [];

    for (const batch of inBatches(assets, TWIN.INSTANCE_RETRIEVE_LIMIT)) {
      const { items } = await this.client.instances.retrieve({
        items: batch.map(({ space, externalId }) => ({ instanceType: 'node', space, externalId })),
        sources: [{ source: DESCRIBABLE_VIEW }],
      });

      for (const instance of items) {
        const properties = DescribablePropertiesSchema.safeParse(
          readView(instance, DESCRIBABLE_VIEW),
        );

        if (properties.success) {
          records.push(toAssetRecord(instance, properties.data));
        }
      }
    }

    return records;
  }

  private async findRevision(revisionId: number): Promise<InstanceReference | undefined> {
    const { items } = await this.client.instances.list({
      instanceType: 'node',
      filter: {
        equals: {
          property: [...CDM.instanceExternalIdProperty],
          value: `${CDM.revisionExternalIdPrefix}${revisionId}`,
        },
      },
      limit: 1,
    });

    const [revision] = items;

    return revision ? { space: revision.space, externalId: revision.externalId } : undefined;
  }

  private async readLinks(revision: InstanceReference): Promise<RevisionLinks> {
    const cadNodes = new Map<string, NodeOrEdge>();
    const assets = new Map<string, NodeOrEdge>();
    let cadNodeCursor: string | undefined;
    let cadNodesRead = 0;

    do {
      const page = await this.readCadNodePage(revision, cadNodeCursor);

      for (const cadNode of page.cadNodes) {
        cadNodes.set(getInstanceKey(cadNode), cadNode);
      }

      for (const asset of page.assets) {
        assets.set(getInstanceKey(asset), asset);
      }

      cadNodesRead += page.cadNodes.length;
      cadNodeCursor = page.nextCursor;
    } while (cadNodeCursor && cadNodesRead < TWIN.CAD_NODE_LIMIT);

    return { cadNodes: [...cadNodes.values()], assets: [...assets.values()] };
  }

  private async readCadNodePage(
    revision: InstanceReference,
    cadNodeCursor: string | undefined,
  ): Promise<RevisionLinks & { nextCursor?: string }> {
    const page = await this.client.instances.query(
      buildLinkQuery(revision, toCursors({ cadNodes: cadNodeCursor })),
    );

    const cadNodes = page.items.cadNodes ?? [];
    const assets = [...(page.items.assets ?? [])];
    let assetCursor = nextPageCursor(page.items.assets, page.nextCursor?.assets);

    while (assetCursor) {
      const assetPage = await this.client.instances.query(
        buildLinkQuery(revision, toCursors({ cadNodes: cadNodeCursor, assets: assetCursor })),
      );

      assets.push(...(assetPage.items.assets ?? []));
      assetCursor = nextPageCursor(assetPage.items.assets, assetPage.nextCursor?.assets);
    }

    return { cadNodes, assets, nextCursor: nextPageCursor(cadNodes, page.nextCursor?.cadNodes) };
  }

  async getNode(
    { modelId, revisionId }: TwinModelReference,
    nodeId: number,
  ): Promise<TwinNodeDetails | undefined> {
    const [node] = await this.client.revisions3D.retrieve3DNodes(modelId, revisionId, [
      { id: nodeId },
    ]);

    if (!node) {
      return undefined;
    }

    return {
      nodeId: node.id,
      treeIndex: node.treeIndex,
      name: node.name,
      depth: node.depth,
      subtreeSize: node.subtreeSize,
      box: node.boundingBox ? { min: node.boundingBox.min, max: node.boundingBox.max } : undefined,
      properties: toProperties(node),
    };
  }
}

export const createThreeDModelRepository = (
  ...parameters: ConstructorParameters<typeof CdfThreeDModelRepository>
): ThreeDModelRepository => new CdfThreeDModelRepository(...parameters);

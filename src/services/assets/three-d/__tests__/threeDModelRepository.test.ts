import type { Node3D, NodeDefinition, QueryRequest, RawPropertyValueV3 } from '@cognite/sdk';
import { describe, expect, it, vi } from 'vitest';

import type { ThreeDClient } from '../../../../types/threeDContext';
import { createThreeDModelRepository } from '../threeDModelRepository';

const REFERENCE = { modelId: 1, revisionId: 10 };
const REVISION = { space: 'plant_3d', externalId: 'cog_3d_revision_10' };
const CAD_NODE_VIEW = {
  type: 'view',
  space: 'cdf_cdm',
  externalId: 'CogniteCADNode',
  version: 'v1',
};
const ASSET_VIEW = { type: 'view', space: 'cdf_cdm', externalId: 'CogniteAsset', version: 'v1' };
const DESCRIBABLE_VIEW = {
  type: 'view',
  space: 'cdf_cdm',
  externalId: 'CogniteDescribable',
  version: 'v1',
};
const PAGE_LIMIT = 5000;
const DMS_ONLY_MESSAGE = 'Not supported in DMS Only project | code: 404';
const PUMP = { space: 'plant', externalId: 'P-201A' };
const VALVE = { space: 'plant', externalId: 'V-301' };

describe(createThreeDModelRepository.name, () => {
  describe('in a hybrid project', () => {
    it("reads the revision's links to data model assets from its 3D asset mappings", async () => {
      // Arrange: a hybrid project stores these links as 3D asset mappings, not as CogniteCADNodes.
      const client = buildHybridClient();

      // Act
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      expect(client.assetMappings3D.list).toHaveBeenCalledWith(1, 10, {
        limit: 1000,
        getDmsInstances: true,
      });
      expect(context.mappings).toEqual([
        { assetKey: 'plant:P-201A', nodeId: 80, treeIndex: 200, subtreeSize: 5 },
        { assetKey: 'plant:V-301', nodeId: 90, treeIndex: 300, subtreeSize: 2 },
      ]);
    });

    it('reads every page of mappings, up to the most the twin reads for one revision', async () => {
      // Arrange
      const pages = pagedResult([pumpMapping()]);
      const client = buildHybridClient();

      vi.mocked(client.assetMappings3D.list).mockReturnValue(pages);

      // Act
      await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      expect(pages.autoPagingToArray).toHaveBeenCalledWith({ limit: 100_000 });
    });

    it("names and describes each asset from the core data model's describable properties", async () => {
      // Arrange
      const client = buildHybridClient();

      // Act
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      expect(client.instances.retrieve).toHaveBeenCalledWith({
        items: [
          { instanceType: 'node', space: 'plant', externalId: 'P-201A' },
          { instanceType: 'node', space: 'plant', externalId: 'V-301' },
        ],
        sources: [{ source: DESCRIBABLE_VIEW }],
      });
      expect(context.assets).toEqual([
        {
          assetKey: 'plant:P-201A',
          name: 'P-201A',
          description: 'Export pump A',
          metadata: [{ key: 'Tags', value: 'pump, export' }],
          nodeId: 80,
          treeIndex: 200,
          subtreeSize: 5,
          mappedNodeCount: 1,
        },
        {
          assetKey: 'plant:V-301',
          name: 'Inlet valve',
          metadata: [{ key: 'Aliases', value: 'XV-301' }],
          nodeId: 90,
          treeIndex: 300,
          subtreeSize: 2,
          mappedNodeCount: 1,
        },
      ]);
    });

    it('reads each linked asset once, however many CAD nodes it has', async () => {
      // Arrange
      const client = buildHybridClient([
        pumpMapping(),
        buildMapping({ nodeId: 81, asset: PUMP, treeIndex: 210, subtreeSize: 1 }),
      ]);

      // Act
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      expect(retrieveRequests(client)[0].items).toEqual([{ instanceType: 'node', ...PUMP }]);
      expect(context.assets.map((asset) => asset.mappedNodeCount)).toEqual([2]);
    });

    it('leaves out mappings to classic assets and mappings without a place in the revision', async () => {
      // Arrange: a classic mapping names an asset id; an older mapping may have no tree index.
      const client = buildHybridClient([
        { nodeId: 70, assetId: 7, treeIndex: 100, subtreeSize: 1 },
        { nodeId: 75, assetInstanceId: VALVE },
        pumpMapping(),
      ]);

      // Act
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      expect(context.mappings).toEqual([
        { assetKey: 'plant:P-201A', nodeId: 80, treeIndex: 200, subtreeSize: 5 },
      ]);
    });

    it('leaves out a linked asset that CDF does not return, as when it was deleted', async () => {
      // Arrange
      const client = buildHybridClient();

      vi.mocked(client.instances.retrieve).mockResolvedValue({ items: [buildDescribedPump()] });

      // Act
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      expect(context.mappings.map((mapping) => mapping.assetKey)).toEqual(['plant:P-201A']);
      expect(context.assets.map((asset) => asset.assetKey)).toEqual(['plant:P-201A']);
    });

    it('names an asset after its external id when it has no name', async () => {
      // Arrange
      const unnamed = { space: 'plant', externalId: 'equipment-42' };
      const client = buildHybridClient([
        buildMapping({ nodeId: 42, asset: unnamed, treeIndex: 420, subtreeSize: 1 }),
      ]);

      vi.mocked(client.instances.retrieve).mockResolvedValue({
        items: [buildDescribed(unnamed, { name: ' ' })],
      });

      // Act
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      expect(context.assets.map((asset) => asset.name)).toEqual(['equipment-42']);
    });

    it('reads the linked assets 1,000 at a time', async () => {
      // Arrange
      const assets = Array.from({ length: 1001 }, (_entry, index) => ({
        space: 'plant',
        externalId: `A-${index}`,
      }));
      const client = buildHybridClient(
        assets.map((asset, index) =>
          buildMapping({ nodeId: index + 1, asset, treeIndex: index + 1, subtreeSize: 1 }),
        ),
      );

      // Act
      await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      expect(retrieveRequests(client).map((request) => request.items.length)).toEqual([1000, 1]);
    });

    it('has no assets, and reads none, when the revision links no data model assets', async () => {
      const client = buildHybridClient([]);
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      expect(context).toEqual({ assets: [], mappings: [] });
      expect(client.instances.retrieve).not.toHaveBeenCalled();
    });

    it('does not look for the links in the core data model', async () => {
      const client = buildHybridClient();

      await createThreeDModelRepository(client).loadContext(REFERENCE);
      expect(client.instances.list).not.toHaveBeenCalled();
      expect(client.instances.query).not.toHaveBeenCalled();
    });

    it('passes asset mapping errors on to the caller', async () => {
      // Arrange
      const client = buildHybridClient();

      vi.mocked(client.assetMappings3D.list).mockReturnValue(
        failingPages(new Error('403 Forbidden')),
      );

      // Act
      const loading = createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      await expect(loading).rejects.toThrow('403 Forbidden');
      expect(client.instances.query).not.toHaveBeenCalled();
    });

    it('passes asset retrieve errors on to the caller', async () => {
      const client = buildHybridClient();

      vi.mocked(client.instances.retrieve).mockRejectedValue(new Error('429 Too Many Requests'));
      await expect(createThreeDModelRepository(client).loadContext(REFERENCE)).rejects.toThrow(
        '429 Too Many Requests',
      );
    });
  });

  describe('in a data-modeling-only project', () => {
    it('reads the links from the core data model once CDF refuses asset mappings', async () => {
      // Arrange
      const client = buildDataModelingOnlyClient();

      // Act
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      expect(client.assetMappings3D.list).toHaveBeenCalledWith(1, 10, {
        limit: 1000,
        getDmsInstances: true,
      });
      expect(context.assets.map((asset) => asset.assetKey)).toEqual(['plant:P-201A']);
    });

    it('stops asking for asset mappings once CDF has refused them', async () => {
      // Arrange
      const client = buildDataModelingOnlyClient();
      const repository = createThreeDModelRepository(client);

      // Act
      await repository.loadContext(REFERENCE);
      await repository.loadContext(REFERENCE);

      // Assert
      expect(client.assetMappings3D.list).toHaveBeenCalledTimes(1);
      expect(client.instances.query).toHaveBeenCalledTimes(2);
    });

    it('looks up the revision by the external id the core data model gives it', async () => {
      const client = buildDataModelingOnlyClient();

      await createThreeDModelRepository(client).loadContext(REFERENCE);
      expect(client.instances.list).toHaveBeenCalledWith({
        instanceType: 'node',
        filter: { equals: { property: ['node', 'externalId'], value: 'cog_3d_revision_10' } },
        limit: 1,
      });
    });

    it("reads the revision's CAD nodes, their 3D objects and the assets on those in one query", async () => {
      // Arrange
      const client = buildDataModelingOnlyClient();

      // Act
      await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      expect(client.instances.list).toHaveBeenCalledTimes(1);
      expect(client.instances.query).toHaveBeenCalledTimes(1);
      expect(queryRequests(client)[0].with).toEqual({
        cadNodes: {
          nodes: {
            filter: {
              and: [
                {
                  hasData: [
                    { type: 'container', space: 'cdf_cdm_3d', externalId: 'CogniteCADNode' },
                  ],
                },
                {
                  containsAny: {
                    property: ['cdf_cdm', 'CogniteCADNode/v1', 'revisions'],
                    values: [REVISION],
                  },
                },
              ],
            },
          },
          limit: PAGE_LIMIT,
        },
        objects: {
          nodes: {
            from: 'cadNodes',
            through: { source: CAD_NODE_VIEW, identifier: 'object3D' },
            direction: 'outwards',
            filter: {
              hasData: [{ type: 'container', space: 'cdf_cdm_3d', externalId: 'Cognite3DObject' }],
            },
          },
          limit: PAGE_LIMIT,
        },
        assets: {
          nodes: {
            from: 'objects',
            through: { source: ASSET_VIEW, identifier: 'object3D' },
            direction: 'inwards',
            filter: { hasData: [ASSET_VIEW] },
          },
          limit: PAGE_LIMIT,
        },
      });
    });

    it('reads only the CAD node and asset properties the twin uses', async () => {
      const client = buildDataModelingOnlyClient();

      await createThreeDModelRepository(client).loadContext(REFERENCE);
      expect(queryRequests(client)[0].select).toEqual({
        cadNodes: {
          sources: [
            {
              source: CAD_NODE_VIEW,
              properties: [
                'object3D',
                'cadNodeReference',
                'revisions',
                'treeIndexes',
                'subTreeSizes',
              ],
            },
          ],
        },
        assets: {
          sources: [
            {
              source: ASSET_VIEW,
              properties: ['name', 'description', 'tags', 'aliases', 'object3D'],
            },
          ],
        },
      });
    });

    it('links each asset to the CAD nodes that share its 3D object, at their place in this revision', async () => {
      // Arrange
      const client = buildDataModelingOnlyClient();

      // Act
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      expect(context.mappings).toEqual([
        { assetKey: 'plant:P-201A', nodeId: 80, treeIndex: 200, subtreeSize: 5 },
      ]);
      expect(context.assets).toEqual([
        {
          assetKey: 'plant:P-201A',
          name: 'P-201A',
          description: 'Export pump A',
          metadata: [{ key: 'Tags', value: 'pump, export' }],
          nodeId: 80,
          treeIndex: 200,
          subtreeSize: 5,
          mappedNodeCount: 1,
        },
      ]);
    });

    it('loads the linked assets without reading their nodes for beacons', async () => {
      const client = buildDataModelingOnlyClient();
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      expect(context).not.toHaveProperty('hotspots');
      expect(client.revisions3D.retrieve3DNodes).not.toHaveBeenCalled();
    });

    it('has no assets when the revision has no core data model instance', async () => {
      const client = buildDataModelingOnlyClient();

      vi.mocked(client.instances.list).mockResolvedValue({ items: [] });
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      expect(context).toEqual({ assets: [], mappings: [] });
      expect(client.instances.query).not.toHaveBeenCalled();
    });

    it("has no assets when none shares a 3D object with the revision's CAD nodes", async () => {
      const client = buildDataModelingOnlyClient();

      vi.mocked(client.instances.query).mockResolvedValue({
        items: { cadNodes: [buildPumpCadNode(), buildValveCadNode()], assets: [] },
        nextCursor: {},
      });
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      expect(context).toEqual({ assets: [], mappings: [] });
    });

    it('reads the next page of CAD nodes once a page is full', async () => {
      // Arrange
      const client = buildDataModelingOnlyClient();

      vi.mocked(client.instances.query)
        .mockResolvedValueOnce({
          items: { cadNodes: buildUnlinkedCadNodes(PAGE_LIMIT), assets: [] },
          nextCursor: { cadNodes: 'cad-page-2' },
        })
        .mockResolvedValueOnce({
          items: { cadNodes: [buildPumpCadNode()], assets: [buildPumpAsset()] },
          nextCursor: {},
        });

      // Act
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      const requests = queryRequests(client);

      expect(requests).toHaveLength(2);
      expect(requests[1].cursors).toEqual({ cadNodes: 'cad-page-2' });
      expect(context.mappings).toEqual([
        { assetKey: 'plant:P-201A', nodeId: 80, treeIndex: 200, subtreeSize: 5 },
      ]);
    });

    it('reads the next page of assets for the same page of CAD nodes, keeping each link once', async () => {
      // Arrange
      const client = buildDataModelingOnlyClient();
      const cadNodes = [buildPumpCadNode(), buildValveCadNode()];

      vi.mocked(client.instances.query)
        .mockResolvedValueOnce({
          items: { cadNodes, assets: [buildPumpAsset(), ...buildUnplacedAssets(PAGE_LIMIT - 1)] },
          nextCursor: { assets: 'asset-page-2' },
        })
        .mockResolvedValueOnce({
          items: { cadNodes, assets: [buildValveAsset()] },
          nextCursor: {},
        });

      // Act
      const context = await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      const requests = queryRequests(client);

      expect(requests).toHaveLength(2);
      expect(requests[1].cursors).toEqual({ assets: 'asset-page-2' });
      expect(context.mappings).toEqual([
        { assetKey: 'plant:P-201A', nodeId: 80, treeIndex: 200, subtreeSize: 5 },
        { assetKey: 'plant:V-301', nodeId: 90, treeIndex: 300, subtreeSize: 2 },
      ]);
    });

    it('holds the CAD node cursor while reading more assets of a later page', async () => {
      // Arrange
      const client = buildDataModelingOnlyClient();
      const cadNodes = [buildPumpCadNode(), buildValveCadNode()];

      vi.mocked(client.instances.query)
        .mockResolvedValueOnce({
          items: { cadNodes: buildUnlinkedCadNodes(PAGE_LIMIT), assets: [] },
          nextCursor: { cadNodes: 'cad-page-2' },
        })
        .mockResolvedValueOnce({
          items: { cadNodes, assets: [buildPumpAsset(), ...buildUnplacedAssets(PAGE_LIMIT - 1)] },
          nextCursor: { assets: 'asset-page-2' },
        })
        .mockResolvedValueOnce({
          items: { cadNodes, assets: [buildValveAsset()] },
          nextCursor: {},
        });

      // Act
      await createThreeDModelRepository(client).loadContext(REFERENCE);

      // Assert
      const requests = queryRequests(client);

      expect(requests).toHaveLength(3);
      expect(requests[2].cursors).toEqual({ cadNodes: 'cad-page-2', assets: 'asset-page-2' });
    });

    it('takes a page shorter than the limit as the last, even when a cursor comes with it', async () => {
      const client = buildDataModelingOnlyClient();

      vi.mocked(client.instances.query).mockResolvedValue({
        items: { cadNodes: [buildPumpCadNode()], assets: [buildPumpAsset()] },
        nextCursor: { cadNodes: 'cad-page-2', assets: 'asset-page-2' },
      });
      await createThreeDModelRepository(client).loadContext(REFERENCE);
      expect(client.instances.query).toHaveBeenCalledTimes(1);
    });

    it('stops at the most CAD nodes the twin reads for one revision', async () => {
      const client = buildDataModelingOnlyClient();

      vi.mocked(client.instances.query).mockResolvedValue({
        items: { cadNodes: buildUnlinkedCadNodes(PAGE_LIMIT), assets: [] },
        nextCursor: { cadNodes: 'more-cad-nodes' },
      });
      await createThreeDModelRepository(client).loadContext(REFERENCE);
      expect(client.instances.query).toHaveBeenCalledTimes(20);
    });

    it('passes revision lookup errors on to the caller', async () => {
      const client = buildDataModelingOnlyClient();

      vi.mocked(client.instances.list).mockRejectedValue(new Error('403 Forbidden'));
      await expect(createThreeDModelRepository(client).loadContext(REFERENCE)).rejects.toThrow(
        '403 Forbidden',
      );
    });

    it('passes query errors on to the caller', async () => {
      const client = buildDataModelingOnlyClient();

      vi.mocked(client.instances.query).mockRejectedValue(new Error('408 Request Timeout'));
      await expect(createThreeDModelRepository(client).loadContext(REFERENCE)).rejects.toThrow(
        '408 Request Timeout',
      );
    });
  });

  it('returns node details with properties flattened', async () => {
    const client = buildThreeDClient();

    vi.mocked(client.revisions3D.retrieve3DNodes).mockResolvedValue([
      buildNode3D({ id: 42, properties: { Item: { Type: 'Pump', Tag: 'P-201A' } } }),
    ]);
    const node = await createThreeDModelRepository(client).getNode(REFERENCE, 42);

    expect(client.revisions3D.retrieve3DNodes).toHaveBeenCalledWith(1, 10, [{ id: 42 }]);
    expect(node?.properties).toEqual([
      { category: 'Item', key: 'Type', value: 'Pump' },
      { category: 'Item', key: 'Tag', value: 'P-201A' },
    ]);
    expect(node?.box).toEqual({ min: [0, 0, 0], max: [2, 3, 4] });
  });

  it('returns nothing for a node the API does not find', async () => {
    const client = buildThreeDClient();

    vi.mocked(client.revisions3D.retrieve3DNodes).mockResolvedValue([]);
    expect(await createThreeDModelRepository(client).getNode(REFERENCE, 42)).toBeUndefined();
  });

  it('passes API errors on to the caller', async () => {
    const client = buildThreeDClient();

    vi.mocked(client.revisions3D.retrieve3DNodes).mockRejectedValue(new Error('403 Forbidden'));
    await expect(createThreeDModelRepository(client).getNode(REFERENCE, 42)).rejects.toThrow(
      '403 Forbidden',
    );
  });
});

type InstanceReference = { space: string; externalId: string };

type MappingFixture = {
  nodeId: number;
  treeIndex?: number;
  subtreeSize?: number;
  assetId?: number;
  assetInstanceId?: InstanceReference;
};

const pagedResult = <Item>(items: Item[]) => ({
  autoPagingToArray: vi.fn(() => Promise.resolve(items)),
});

const failingPages = (error: Error) => ({ autoPagingToArray: vi.fn(() => Promise.reject(error)) });

const buildNode3D = (overrides: Partial<Node3D> = {}): Node3D => ({
  id: 1000,
  treeIndex: 1,
  parentId: 999,
  depth: 1,
  name: 'Pump A',
  subtreeSize: 12,
  boundingBox: { min: [0, 0, 0], max: [2, 3, 4] },
  ...overrides,
});

const buildThreeDClient = (overrides: Partial<ThreeDClient> = {}): ThreeDClient => ({
  revisions3D: {
    retrieve3DNodes: vi.fn(() => Promise.resolve([buildNode3D()])),
  },
  assetMappings3D: { list: vi.fn(() => pagedResult<MappingFixture>([])) },
  instances: {
    list: vi.fn(() => Promise.resolve({ items: [] })),
    query: vi.fn(() => Promise.resolve({ items: {} })),
    retrieve: vi.fn(() => Promise.resolve({ items: [] })),
  },
  ...overrides,
});

const buildHybridClient = (
  mappings: MappingFixture[] = [pumpMapping(), valveMapping()],
): ThreeDClient => {
  const client = buildThreeDClient();

  vi.mocked(client.assetMappings3D.list).mockReturnValue(pagedResult(mappings));
  vi.mocked(client.instances.retrieve).mockResolvedValue({
    items: [buildDescribedPump(), buildDescribedValve()],
  });

  return client;
};

const pumpMapping = (): MappingFixture =>
  buildMapping({ nodeId: 80, asset: PUMP, treeIndex: 200, subtreeSize: 5 });

const valveMapping = (): MappingFixture =>
  buildMapping({ nodeId: 90, asset: VALVE, treeIndex: 300, subtreeSize: 2 });

const buildMapping = ({
  nodeId,
  asset,
  treeIndex,
  subtreeSize,
}: {
  nodeId: number;
  asset: InstanceReference;
  treeIndex: number;
  subtreeSize: number;
}): MappingFixture => ({ nodeId, treeIndex, subtreeSize, assetInstanceId: asset });

const retrieveRequests = (client: ThreeDClient) =>
  vi.mocked(client.instances.retrieve).mock.calls.map(([request]) => request);

const buildDescribedPump = (): NodeDefinition =>
  buildDescribed(PUMP, { name: 'P-201A', description: 'Export pump A', tags: ['pump', 'export'] });

const buildDescribedValve = (): NodeDefinition =>
  buildDescribed(VALVE, { name: 'Inlet valve', aliases: ['XV-301'] });

const buildDescribed = (
  { space, externalId }: InstanceReference,
  properties: Record<string, RawPropertyValueV3>,
): NodeDefinition => buildInstance(space, externalId, { 'CogniteDescribable/v1': properties });

const buildDataModelingOnlyClient = (): ThreeDClient => {
  const client = buildThreeDClient();

  vi.mocked(client.assetMappings3D.list).mockReturnValue(failingPages(new Error(DMS_ONLY_MESSAGE)));
  vi.mocked(client.instances.list).mockResolvedValue({
    items: [buildInstance(REVISION.space, REVISION.externalId, {})],
  });
  vi.mocked(client.instances.query).mockResolvedValue({
    items: { cadNodes: [buildPumpCadNode(), buildValveCadNode()], assets: [buildPumpAsset()] },
    nextCursor: {},
  });

  return client;
};

const queryRequests = (client: ThreeDClient): QueryRequest[] =>
  vi.mocked(client.instances.query).mock.calls.map(([request]) => request);

const buildPumpCadNode = (): NodeDefinition =>
  buildInstance('plant_3d', 'cad-80', {
    'CogniteCADNode/v1': {
      object3D: { space: 'plant_3d', externalId: 'obj-pump' },
      cadNodeReference: '80',
      revisions: [{ space: 'plant_3d', externalId: 'cog_3d_revision_9' }, REVISION],
      treeIndexes: [190, 200],
      subTreeSizes: [4, 5],
    },
  });

const buildValveCadNode = (): NodeDefinition =>
  buildCadNode({ nodeId: 90, object3D: 'obj-valve', treeIndex: 300, subtreeSize: 2 });

const buildCadNode = ({
  nodeId,
  object3D,
  treeIndex,
  subtreeSize,
}: {
  nodeId: number;
  object3D: string;
  treeIndex: number;
  subtreeSize: number;
}): NodeDefinition =>
  buildInstance('plant_3d', `cad-${nodeId}`, {
    'CogniteCADNode/v1': {
      object3D: { space: 'plant_3d', externalId: object3D },
      cadNodeReference: String(nodeId),
      revisions: [REVISION],
      treeIndexes: [treeIndex],
      subTreeSizes: [subtreeSize],
    },
  });

const buildUnlinkedCadNodes = (count: number): NodeDefinition[] =>
  Array.from({ length: count }, (_entry, index) =>
    buildCadNode({
      nodeId: 10_000 + index,
      object3D: `obj-unlinked-${index}`,
      treeIndex: 10_000 + index,
      subtreeSize: 1,
    }),
  );

const buildPumpAsset = (): NodeDefinition =>
  buildAsset('P-201A', 'obj-pump', { description: 'Export pump A', tags: ['pump', 'export'] });

const buildValveAsset = (): NodeDefinition => buildAsset('V-301', 'obj-valve');

const buildUnplacedAssets = (count: number): NodeDefinition[] =>
  Array.from({ length: count }, (_entry, index) =>
    buildAsset(`A-${index}`, `obj-elsewhere-${index}`),
  );

const buildAsset = (
  externalId: string,
  object3D: string,
  properties: Record<string, RawPropertyValueV3> = {},
): NodeDefinition =>
  buildInstance('plant', externalId, {
    'CogniteAsset/v1': {
      name: externalId,
      object3D: { space: 'plant_3d', externalId: object3D },
      ...properties,
    },
  });

const buildInstance = (
  space: string,
  externalId: string,
  views: Record<string, Record<string, RawPropertyValueV3>>,
): NodeDefinition => ({
  instanceType: 'node',
  space,
  externalId,
  version: 1,
  createdTime: 0,
  lastUpdatedTime: 0,
  properties: { cdf_cdm: views },
});

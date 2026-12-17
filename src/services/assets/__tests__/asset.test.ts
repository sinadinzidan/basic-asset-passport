import type { AggregatedResultItem, CogniteClient } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeNodeInstance, makeQueryResponse, makeViewDefinition } from '../../../__mocks__/cdf';
import { makeOfflineSdkClient, stubModelViews } from '../../../__mocks__/cogniteClient';
import { ASSET_QUERY_LIMIT, ASSET_SEARCH_LIMIT } from '../../../constants/assets';
import { TestPropertyType } from '../../../enums/testPropertyType';
import { createAssetService } from '../asset';

const assetView = makeViewDefinition('Asset', { name: {} });
const assetReference = {
  type: 'view',
  space: assetView.space,
  externalId: 'Asset',
  version: assetView.version,
};
const PLANT_PATH = [assetView.space, `Asset/${assetView.version}`, 'plantName'];
const PARENT_PATH = [assetView.space, `Asset/${assetView.version}`, 'parent'];
const treeView = makeViewDefinition('Asset', {
  name: {},
  parent: { type: TestPropertyType.DIRECT },
});
const PUMP_PARENT = { space: 'instances', externalId: 'FLOC-1' };
const VALVE_STATION = { space: 'instances', externalId: 'FLOC-9' };

describe('listAssets', () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
  });

  it('queries one page of Asset nodes and selects the list properties', async () => {
    // Arrange
    stubModelViews(client, [assetView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    // Act
    await createAssetService(client).listAssets();

    // Assert
    expect(query).toHaveBeenCalledWith({
      with: {
        assets: {
          nodes: { filter: { hasData: [assetReference] } },
          limit: ASSET_QUERY_LIMIT,
        },
      },
      select: {
        assets: {
          sources: [
            {
              source: assetReference,
              properties: ['name', 'description', 'plantName', 'flocStatus', 'abcIndicatorName'],
            },
          ],
        },
      },
    });
  });

  it('continues from the given cursor', async () => {
    stubModelViews(client, [assetView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    await createAssetService(client).listAssets({ cursor: 'page-2' });

    expect(query).toHaveBeenCalledWith(expect.objectContaining({ cursors: { assets: 'page-2' } }));
  });

  it('reads the asked page size', async () => {
    stubModelViews(client, [assetView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    await createAssetService(client).listAssets({ pageSize: 50 });

    expect(query.mock.calls[0]?.[0].with.assets).toEqual(expect.objectContaining({ limit: 50 }));
  });

  it('reads only the assets of the asked plant', async () => {
    stubModelViews(client, [assetView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    await createAssetService(client).listAssets({ pageSize: 50, plantName: 'Ruwais' });

    expect(query.mock.calls[0]?.[0].with.assets).toEqual(
      expect.objectContaining({
        nodes: {
          filter: {
            and: [
              { hasData: [assetReference] },
              { equals: { property: PLANT_PATH, value: 'Ruwais' } },
            ],
          },
        },
      }),
    );
  });

  it('fails the load when a property is not text, instead of showing it as missing', async () => {
    stubModelViews(client, [assetView]);
    const node = makeNodeInstance(
      assetView,
      { space: 'instances', externalId: 'FLOC-1' },
      { name: 'Cooling Water Pump', abcIndicatorName: 42 },
    );

    vi.spyOn(client.instances, 'query').mockResolvedValue(makeQueryResponse({ assets: [node] }));

    await expect(createAssetService(client).listAssets()).rejects.toThrow(/abcIndicatorName/);
  });

  it('maps nodes to list items and exposes the next cursor', async () => {
    // Arrange
    stubModelViews(client, [assetView]);
    const node = makeNodeInstance(
      assetView,
      { space: 'instances', externalId: 'FLOC-1' },
      {
        name: 'Cooling Water Pump',
        description: '   ',
        plantName: 'North Plant',
        flocStatus: 'Operating',
      },
    );

    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({ assets: [node] }, { assets: 'next' }),
    );

    // Act
    const page = await createAssetService(client).listAssets();

    // Assert
    expect(page).toEqual({
      items: [
        {
          space: 'instances',
          externalId: 'FLOC-1',
          name: 'Cooling Water Pump',
          description: null,
          plantName: 'North Plant',
          flocStatus: 'Operating',
          abcIndicatorName: null,
        },
      ],
      nextCursor: 'next',
      hasMore: true,
    });
  });

  it('returns an empty last page when nothing matches', async () => {
    stubModelViews(client, [assetView]);
    vi.spyOn(client.instances, 'query').mockResolvedValue(makeQueryResponse({}));

    await expect(createAssetService(client).listAssets()).resolves.toEqual({
      items: [],
      nextCursor: null,
      hasMore: false,
    });
  });

  it('throws when the Asset view does not exist', async () => {
    stubModelViews(client, [makeViewDefinition('Equipment')]);

    await expect(createAssetService(client).listAssets()).rejects.toThrow(
      'The Asset view was not found in the dm_idi_asset_passport data model.',
    );
  });

  it('propagates query failures', async () => {
    stubModelViews(client, [assetView]);
    vi.spyOn(client.instances, 'query').mockRejectedValue(new Error('query failed'));

    await expect(createAssetService(client).listAssets()).rejects.toThrow('query failed');
  });
});

describe('listRootAssets', () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
    vi.spyOn(client.instances, 'aggregate').mockResolvedValue({ items: [] });
  });

  it('reads one unsorted page of the assets that have no parent', async () => {
    // Arrange
    stubModelViews(client, [treeView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    // Act
    await createAssetService(client).listRootAssets({ cursor: 'page-2', pageSize: 50 });

    // Assert
    const request = query.mock.calls[0]?.[0];

    expect(request?.cursors).toEqual({ assets: 'page-2' });
    expect(request?.with.assets).toEqual({
      nodes: {
        filter: {
          and: [{ hasData: [assetReference] }, { not: { exists: { property: PARENT_PATH } } }],
        },
      },
      limit: 50,
    });
  });

  it('reads only the top-level assets of the asked plant', async () => {
    stubModelViews(client, [treeView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    await createAssetService(client).listRootAssets({ pageSize: 50, plantName: 'Ruwais' });

    expect(query.mock.calls[0]?.[0].with.assets).toEqual(
      expect.objectContaining({
        nodes: {
          filter: {
            and: [
              { hasData: [assetReference] },
              { not: { exists: { property: PARENT_PATH } } },
              { equals: { property: PLANT_PATH, value: 'Ruwais' } },
            ],
          },
        },
      }),
    );
  });

  it('lists the children of the tree top as the top level when one is given', async () => {
    stubModelViews(client, [treeView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    await createAssetService(client).listRootAssets({ pageSize: 50, treeTop: PUMP_PARENT });

    expect(query.mock.calls[0]?.[0].with.assets).toEqual({
      nodes: {
        filter: {
          and: [
            { hasData: [assetReference] },
            { equals: { property: PARENT_PATH, value: PUMP_PARENT } },
          ],
        },
      },
      limit: 50,
    });
  });

  it('lists every asset flat when the Asset view has no parent property', async () => {
    stubModelViews(client, [assetView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    await createAssetService(client).listRootAssets();

    expect(query.mock.calls[0]?.[0].with.assets).toEqual({
      nodes: { filter: { hasData: [assetReference] } },
      limit: ASSET_QUERY_LIMIT,
    });
  });

  it('maps the page and exposes the next cursor', async () => {
    stubModelViews(client, [treeView]);
    const node = makeNodeInstance(treeView, PUMP_PARENT, { name: 'Pump station' });

    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({ assets: [node] }, { assets: 'next' }),
    );

    const page = await createAssetService(client).listRootAssets();

    expect(page).toEqual(
      expect.objectContaining({ nextCursor: 'next', hasMore: true, items: [expect.anything()] }),
    );
    expect(page.items[0]?.name).toBe('Pump station');
  });
});

describe('child counts', () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
  });

  it('counts the children of the page rows with one aggregate grouped by parent', async () => {
    // Arrange
    stubModelViews(client, [treeView]);
    const pump = makeNodeInstance(treeView, PUMP_PARENT, { name: 'Pump station' });
    const valve = makeNodeInstance(treeView, VALVE_STATION, { name: 'Valve station' });

    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({ assets: [pump, valve] }),
    );
    const aggregate = vi
      .spyOn(client.instances, 'aggregate')
      .mockResolvedValue({ items: [makeParentGroup(PUMP_PARENT, 3)] });

    // Act
    const page = await createAssetService(client).listRootAssets();

    // Assert
    expect(aggregate).toHaveBeenCalledWith({
      view: assetReference,
      instanceType: 'node',
      groupBy: ['parent'],
      aggregates: [{ count: { property: 'externalId' } }],
      filter: { in: { property: PARENT_PATH, values: [PUMP_PARENT, VALVE_STATION] } },
      limit: 2,
    });
    expect(page.items.map((item) => item.childCount)).toEqual([3, 0]);
  });

  it('counts the children of a page of child assets too', async () => {
    stubModelViews(client, [treeView]);
    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({ assets: [makeNodeInstance(treeView, VALVE_STATION, {})] }),
    );
    vi.spyOn(client.instances, 'aggregate').mockResolvedValue({
      items: [makeParentGroup(VALVE_STATION, 2)],
    });

    const page = await createAssetService(client).listChildAssets(PUMP_PARENT);

    expect(page.items[0]?.childCount).toBe(2);
  });

  it('does not count when the page is empty', async () => {
    stubModelViews(client, [treeView]);
    vi.spyOn(client.instances, 'query').mockResolvedValue(makeQueryResponse({ assets: [] }));
    const aggregate = vi.spyOn(client.instances, 'aggregate');

    await createAssetService(client).listRootAssets();

    expect(aggregate).not.toHaveBeenCalled();
  });

  it('does not count when the Asset view has no parent property', async () => {
    stubModelViews(client, [assetView]);
    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({ assets: [makeNodeInstance(assetView, PUMP_PARENT, {})] }),
    );
    const aggregate = vi.spyOn(client.instances, 'aggregate');

    const page = await createAssetService(client).listRootAssets();

    expect(aggregate).not.toHaveBeenCalled();
    expect(page.items[0]).not.toHaveProperty('childCount');
  });

  it('does not count the rows of the flat register list', async () => {
    stubModelViews(client, [treeView]);
    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({ assets: [makeNodeInstance(treeView, PUMP_PARENT, {})] }),
    );
    const aggregate = vi.spyOn(client.instances, 'aggregate');

    await createAssetService(client).listAssets();

    expect(aggregate).not.toHaveBeenCalled();
  });

  it('fails the page when the children cannot be counted', async () => {
    stubModelViews(client, [treeView]);
    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({ assets: [makeNodeInstance(treeView, PUMP_PARENT, {})] }),
    );
    vi.spyOn(client.instances, 'aggregate').mockRejectedValue(new Error('408 Request Timeout'));

    await expect(createAssetService(client).listRootAssets()).rejects.toThrow(
      '408 Request Timeout',
    );
  });
});

describe('findTreeTop', () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
  });

  it('starts the tree at the assets without a parent when there are any', async () => {
    // Arrange
    stubModelViews(client, [treeView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(
        makeQueryResponse({ assets: [makeNodeInstance(treeView, PUMP_PARENT, {})] }),
      );

    // Act
    const top = await createAssetService(client).findTreeTop('Ruwais');

    // Assert
    expect(top).toBeNull();
    expect(query).toHaveBeenCalledTimes(1);
    expect(query.mock.calls[0]?.[0].with.assets).toEqual({
      nodes: {
        filter: {
          and: [
            { hasData: [assetReference] },
            { not: { exists: { property: PARENT_PATH } } },
            { equals: { property: PLANT_PATH, value: 'Ruwais' } },
          ],
        },
      },
      limit: 1,
    });
  });

  it('follows the parents of an asset up to the first one outside the plant', async () => {
    // Arrange
    stubModelViews(client, [treeView]);
    const site = { space: 'instances', externalId: 'SITE' };
    const unit = makeNodeInstance(treeView, PUMP_PARENT, { parent: site });
    const pump = makeNodeInstance(
      treeView,
      { space: 'instances', externalId: 'FLOC-2' },
      { parent: PUMP_PARENT },
    );
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValueOnce(makeQueryResponse({ assets: [] }))
      .mockResolvedValueOnce(makeQueryResponse({ assets: [pump] }))
      .mockResolvedValueOnce(makeQueryResponse({ assets: [unit] }))
      .mockResolvedValueOnce(makeQueryResponse({ assets: [] }));

    // Act
    const top = await createAssetService(client).findTreeTop('Ruwais');

    // Assert
    expect(top).toEqual(site);
    expect(query).toHaveBeenCalledTimes(4);
    expect(query.mock.calls[3]?.[0].with.assets).toEqual({
      nodes: {
        filter: {
          and: [
            { hasData: [assetReference] },
            { equals: { property: PLANT_PATH, value: 'Ruwais' } },
            { equals: { property: ['node', 'space'], value: 'instances' } },
            { equals: { property: ['node', 'externalId'], value: 'SITE' } },
          ],
        },
      },
      limit: 1,
    });
  });

  it('starts at the assets without a parent when the plant has no assets', async () => {
    stubModelViews(client, [treeView]);
    vi.spyOn(client.instances, 'query').mockResolvedValue(makeQueryResponse({ assets: [] }));

    await expect(createAssetService(client).findTreeTop('Ruwais')).resolves.toBeNull();
  });

  it('does not query when the Asset view has no parent property', async () => {
    stubModelViews(client, [assetView]);
    const query = vi.spyOn(client.instances, 'query');

    await expect(createAssetService(client).findTreeTop()).resolves.toBeNull();
    expect(query).not.toHaveBeenCalled();
  });
});

describe('listAssetBranches', () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
  });

  it('reads the given assets, then their parents, up to the top of the tree', async () => {
    // Arrange
    stubModelViews(client, [treeView]);
    const pump = { space: 'instances', externalId: 'FLOC-2' };
    const site = { space: 'instances', externalId: 'SITE' };
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValueOnce(
        makeQueryResponse({
          assets: [makeNodeInstance(treeView, pump, { name: 'Pump', parent: PUMP_PARENT })],
        }),
      )
      .mockResolvedValueOnce(
        makeQueryResponse({
          assets: [makeNodeInstance(treeView, PUMP_PARENT, { name: 'Unit', parent: site })],
        }),
      )
      .mockResolvedValueOnce(
        makeQueryResponse({ assets: [makeNodeInstance(treeView, site, { name: 'Site' })] }),
      );

    // Act
    const branches = await createAssetService(client).listAssetBranches([pump, pump]);

    // Assert
    expect(query).toHaveBeenCalledTimes(3);
    expect(query.mock.calls[0]?.[0].with.assets).toEqual({
      nodes: {
        filter: { and: [{ hasData: [assetReference] }, { instanceReferences: [pump] }] },
      },
      limit: 1,
    });
    expect(query.mock.calls[0]?.[0].select.assets?.sources?.[0]?.properties).toContain('parent');
    expect(query.mock.calls[1]?.[0].with.assets).toMatchObject({
      nodes: {
        filter: { and: [{ hasData: [assetReference] }, { instanceReferences: [PUMP_PARENT] }] },
      },
    });
    expect(branches.map(({ externalId, name, parent }) => ({ externalId, name, parent }))).toEqual([
      { externalId: 'FLOC-2', name: 'Pump', parent: PUMP_PARENT },
      { externalId: 'FLOC-1', name: 'Unit', parent: site },
      { externalId: 'SITE', name: 'Site', parent: null },
    ]);
  });

  it('reads the assets in batches of at most one thousand', async () => {
    stubModelViews(client, [treeView]);
    const references = Array.from({ length: 1001 }, (_value, index) => ({
      space: 'instances',
      externalId: `FLOC-${index}`,
    }));
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    await createAssetService(client).listAssetBranches(references);

    expect(query).toHaveBeenCalledTimes(2);
    expect(query.mock.calls[0]?.[0].with.assets?.limit).toBe(1000);
    expect(query.mock.calls[1]?.[0].with.assets?.limit).toBe(1);
  });

  it('also finds the plant register assets named like the 3D assets, reading the plant page by page', async () => {
    // Arrange
    stubModelViews(client, [treeView]);
    const motor = { space: 'plant-data', externalId: 'MOTOR-1' };
    const pump = { space: 'plant-data', externalId: 'P-101' };
    const other = { space: 'plant-data', externalId: 'V-9' };
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValueOnce(makeQueryResponse({ assets: [] }))
      .mockResolvedValueOnce(
        makeQueryResponse(
          {
            assets: [
              makeNodeInstance(treeView, motor, { name: 'Motor 1' }),
              makeNodeInstance(treeView, other, { name: 'Valve 9' }),
            ],
          },
          { assets: 'cursor-2' },
        ),
      )
      .mockResolvedValueOnce(
        makeQueryResponse({ assets: [makeNodeInstance(treeView, pump, { name: 'Pump' })] }),
      );

    // Act
    const branches = await createAssetService(client).listAssetBranches(
      [{ space: 'cad', externalId: 'cad-node-1' }],
      ['MOTOR 1', 'p101'],
      'Ruwais',
    );

    // Assert
    expect(query).toHaveBeenCalledTimes(3);
    expect(query.mock.calls[1]?.[0].with.assets).toEqual({
      nodes: {
        filter: {
          and: [
            { hasData: [assetReference] },
            { equals: { property: PLANT_PATH, value: 'Ruwais' } },
          ],
        },
      },
      limit: 1000,
    });
    expect(query.mock.calls[2]?.[0].cursors).toEqual({ assets: 'cursor-2' });
    expect(branches.map((asset) => asset.externalId)).toEqual(['MOTOR-1', 'P-101']);
  });

  it('reads no register pages when there is no 3D asset label', async () => {
    stubModelViews(client, [treeView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    await createAssetService(client).listAssetBranches([PUMP_PARENT], [], 'Ruwais');

    expect(query).toHaveBeenCalledTimes(1);
  });

  it('reads only the given assets when the Asset view has no parent property', async () => {
    stubModelViews(client, [assetView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(
        makeQueryResponse({ assets: [makeNodeInstance(assetView, PUMP_PARENT, { name: 'Unit' })] }),
      );

    const branches = await createAssetService(client).listAssetBranches([PUMP_PARENT]);

    expect(query).toHaveBeenCalledTimes(1);
    expect(branches).toMatchObject([{ externalId: 'FLOC-1', parent: null }]);
  });

  it('does not query for no assets', async () => {
    stubModelViews(client, [treeView]);
    const query = vi.spyOn(client.instances, 'query');

    await expect(createAssetService(client).listAssetBranches([])).resolves.toEqual([]);
    expect(query).not.toHaveBeenCalled();
  });
});

describe('listHighCriticalityAssets', () => {
  const HIGH = 'A - High criticality';
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
  });

  it('reads the 3D assets by instance reference, then the plant page by page filtered only on its name', async () => {
    // Arrange
    stubModelViews(client, [treeView]);
    const scenePump = { space: 'instances', externalId: 'FLOC-2' };
    const motor = { space: 'plant-data', externalId: 'MOTOR-1' };
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValueOnce(
        makeQueryResponse({
          assets: [makeNodeInstance(treeView, scenePump, { name: 'Pump', abcIndicatorName: HIGH })],
        }),
      )
      .mockResolvedValueOnce(
        makeQueryResponse(
          {
            assets: [makeNodeInstance(treeView, VALVE_STATION, { name: 'Valve' })],
          },
          { assets: 'cursor-2' },
        ),
      )
      .mockResolvedValueOnce(
        makeQueryResponse({
          assets: [makeNodeInstance(treeView, motor, { name: 'Motor 1', abcIndicatorName: HIGH })],
        }),
      );

    // Act
    const assets = await createAssetService(client).listHighCriticalityAssets(
      [scenePump, scenePump],
      ['MOTOR 1'],
      'Ruwais',
    );

    // Assert
    expect(query).toHaveBeenCalledTimes(3);
    expect(query.mock.calls[0]?.[0].with.assets).toEqual({
      nodes: {
        filter: { and: [{ hasData: [assetReference] }, { instanceReferences: [scenePump] }] },
      },
      limit: 1,
    });
    expect(query.mock.calls[1]?.[0].with.assets).toEqual({
      nodes: {
        filter: {
          and: [
            { hasData: [assetReference] },
            { equals: { property: PLANT_PATH, value: 'Ruwais' } },
          ],
        },
      },
      limit: 1000,
    });
    expect(query.mock.calls[1]?.[0].select.assets?.sources?.[0]?.properties).toContain(
      'abcIndicatorName',
    );
    expect(query.mock.calls[2]?.[0].cursors).toEqual({ assets: 'cursor-2' });
    expect(
      assets.map(({ externalId, name, abcIndicatorName }) => ({
        externalId,
        name,
        abcIndicatorName,
      })),
    ).toEqual([
      { externalId: 'FLOC-2', name: 'Pump', abcIndicatorName: HIGH },
      { externalId: 'MOTOR-1', name: 'Motor 1', abcIndicatorName: HIGH },
    ]);
  });

  it('keeps only the assets of high criticality, each once', async () => {
    stubModelViews(client, [treeView]);
    const medium = { space: 'instances', externalId: 'FLOC-3' };

    vi.spyOn(client.instances, 'query')
      .mockResolvedValueOnce(
        makeQueryResponse({
          assets: [
            makeNodeInstance(treeView, PUMP_PARENT, { name: 'P-101', abcIndicatorName: HIGH }),
            makeNodeInstance(treeView, medium, {
              name: 'V-9',
              abcIndicatorName: 'B - Medium criticality',
            }),
            makeNodeInstance(treeView, VALVE_STATION, { name: 'K-1' }),
          ],
        }),
      )
      .mockResolvedValueOnce(
        makeQueryResponse({
          assets: [
            makeNodeInstance(treeView, PUMP_PARENT, { name: 'P-101', abcIndicatorName: HIGH }),
          ],
        }),
      );

    const assets = await createAssetService(client).listHighCriticalityAssets(
      [PUMP_PARENT, medium, VALVE_STATION],
      ['P-101'],
    );

    expect(assets.map((asset) => asset.externalId)).toEqual(['FLOC-1']);
  });

  it('does not read the parents of the assets', async () => {
    stubModelViews(client, [treeView]);
    const query = vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({
        assets: [
          makeNodeInstance(treeView, VALVE_STATION, {
            name: 'Valve',
            abcIndicatorName: HIGH,
            parent: PUMP_PARENT,
          }),
        ],
      }),
    );

    await createAssetService(client).listHighCriticalityAssets([VALVE_STATION]);

    expect(query).toHaveBeenCalledTimes(1);
  });

  it('does not query for no 3D assets and no labels', async () => {
    stubModelViews(client, [treeView]);
    const query = vi.spyOn(client.instances, 'query');

    await expect(createAssetService(client).listHighCriticalityAssets([], [])).resolves.toEqual([]);
    expect(query).not.toHaveBeenCalled();
  });

  it('fails when CDF rejects a read', async () => {
    stubModelViews(client, [treeView]);
    vi.spyOn(client.instances, 'query').mockRejectedValue(new Error('429 Too Many Requests'));

    await expect(
      createAssetService(client).listHighCriticalityAssets([VALVE_STATION]),
    ).rejects.toThrow('429 Too Many Requests');
  });

  it('fails when a criticality is not text', async () => {
    stubModelViews(client, [treeView]);
    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({
        assets: [makeNodeInstance(treeView, VALVE_STATION, { abcIndicatorName: 7 })],
      }),
    );

    await expect(
      createAssetService(client).listHighCriticalityAssets([VALVE_STATION]),
    ).rejects.toThrow();
  });
});

describe('listChildAssets', () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
    vi.spyOn(client.instances, 'aggregate').mockResolvedValue({ items: [] });
  });

  it('reads one unsorted page of the assets whose parent is the given asset', async () => {
    // Arrange
    stubModelViews(client, [treeView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    // Act
    await createAssetService(client).listChildAssets(PUMP_PARENT, 'page-2', 50);

    // Assert
    const request = query.mock.calls[0]?.[0];

    expect(request?.cursors).toEqual({ assets: 'page-2' });
    expect(request?.with.assets).toEqual({
      nodes: {
        filter: {
          and: [
            { hasData: [assetReference] },
            { equals: { property: PARENT_PATH, value: PUMP_PARENT } },
          ],
        },
      },
      limit: 50,
    });
  });

  it('maps the child page and exposes the next cursor', async () => {
    stubModelViews(client, [treeView]);
    const node = makeNodeInstance(
      treeView,
      { space: 'instances', externalId: 'FLOC-2' },
      { name: 'Cooling Water Pump' },
    );

    vi.spyOn(client.instances, 'query').mockResolvedValue(
      makeQueryResponse({ assets: [node] }, { assets: 'next' }),
    );

    const page = await createAssetService(client).listChildAssets(PUMP_PARENT);

    expect(page.nextCursor).toBe('next');
    expect(page.items.map((item) => item.externalId)).toEqual(['FLOC-2']);
  });

  it('returns no children without a query when the Asset view has no parent property', async () => {
    stubModelViews(client, [assetView]);
    const query = vi.spyOn(client.instances, 'query');

    const page = await createAssetService(client).listChildAssets(PUMP_PARENT);

    expect(page).toEqual({ items: [], nextCursor: null, hasMore: false });
    expect(query).not.toHaveBeenCalled();
  });

  it('propagates query failures', async () => {
    stubModelViews(client, [treeView]);
    vi.spyOn(client.instances, 'query').mockRejectedValue(new Error('query failed'));

    await expect(createAssetService(client).listChildAssets(PUMP_PARENT)).rejects.toThrow(
      'query failed',
    );
  });
});

describe('searchAssets', () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
  });

  it('searches the Asset view for the text in name, description and plant', async () => {
    // Arrange
    stubModelViews(client, [assetView]);
    const search = vi.spyOn(client.instances, 'search').mockResolvedValue({ items: [] });

    // Act
    await createAssetService(client).searchAssets('pump');

    // Assert
    expect(search).toHaveBeenCalledWith({
      view: assetReference,
      query: 'pump',
      instanceType: 'node',
      properties: ['name', 'description', 'plantName'],
      limit: ASSET_SEARCH_LIMIT + 1,
    });
  });

  it('searches only the assets of the asked plant', async () => {
    stubModelViews(client, [assetView]);
    const search = vi.spyOn(client.instances, 'search').mockResolvedValue({ items: [] });

    await createAssetService(client).searchAssets('pump', 'Ruwais');

    expect(search).toHaveBeenCalledWith(
      expect.objectContaining({
        filter: { equals: { property: PLANT_PATH, value: 'Ruwais' } },
      }),
    );
  });

  it('maps the matches to list items and has no further page', async () => {
    // Arrange
    stubModelViews(client, [assetView]);
    const node = makeNodeInstance(
      assetView,
      { space: 'instances', externalId: 'FLOC-2' },
      {
        name: 'Feed Pump',
        description: 'Feeds the boiler',
        plantName: 'South Plant',
        flocStatus: 'Operating',
        abcIndicatorName: 'B',
      },
    );

    vi.spyOn(client.instances, 'search').mockResolvedValue({ items: [node] });

    // Act
    const page = await createAssetService(client).searchAssets('pump');

    // Assert
    expect(page).toEqual({
      items: [
        {
          space: 'instances',
          externalId: 'FLOC-2',
          name: 'Feed Pump',
          description: 'Feeds the boiler',
          plantName: 'South Plant',
          flocStatus: 'Operating',
          abcIndicatorName: 'B',
        },
      ],
      nextCursor: null,
      hasMore: false,
    });
  });

  it('keeps the first matches and says there are more when the limit is passed', async () => {
    stubModelViews(client, [assetView]);
    const nodes = Array.from({ length: ASSET_SEARCH_LIMIT + 1 }, (_item, index) =>
      makeNodeInstance(assetView, { space: 'instances', externalId: `FLOC-${index}` }, {}),
    );

    vi.spyOn(client.instances, 'search').mockResolvedValue({ items: nodes });

    const page = await createAssetService(client).searchAssets('pump');

    expect(page.items).toHaveLength(ASSET_SEARCH_LIMIT);
    expect(page.hasMore).toBe(true);
  });

  it('has no more matches when exactly the limit matched', async () => {
    stubModelViews(client, [assetView]);
    const nodes = Array.from({ length: ASSET_SEARCH_LIMIT }, (_item, index) =>
      makeNodeInstance(assetView, { space: 'instances', externalId: `FLOC-${index}` }, {}),
    );

    vi.spyOn(client.instances, 'search').mockResolvedValue({ items: nodes });

    const page = await createAssetService(client).searchAssets('pump');

    expect(page.items).toHaveLength(ASSET_SEARCH_LIMIT);
    expect(page.hasMore).toBe(false);
  });

  it('throws when the Asset view does not exist', async () => {
    stubModelViews(client, [makeViewDefinition('Equipment')]);

    await expect(createAssetService(client).searchAssets('pump')).rejects.toThrow(
      'The Asset view was not found in the dm_idi_asset_passport data model.',
    );
  });

  it('propagates search failures', async () => {
    stubModelViews(client, [assetView]);
    vi.spyOn(client.instances, 'search').mockRejectedValue(new Error('search failed'));

    await expect(createAssetService(client).searchAssets('pump')).rejects.toThrow('search failed');
  });
});

describe('listPlantNames', () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
  });

  it('groups the assets by plant on the server', async () => {
    // Arrange
    stubModelViews(client, [assetView]);
    const aggregate = vi.spyOn(client.instances, 'aggregate').mockResolvedValue({ items: [] });

    // Act
    await createAssetService(client).listPlantNames();

    // Assert
    expect(aggregate).toHaveBeenCalledWith({
      view: assetReference,
      instanceType: 'node',
      groupBy: ['plantName'],
      aggregates: [{ count: { property: 'externalId' } }],
      limit: 1000,
    });
  });

  it('returns the plant names that are set', async () => {
    stubModelViews(client, [assetView]);
    vi.spyOn(client.instances, 'aggregate').mockResolvedValue({
      items: [
        makePlantGroup('Ruwais'),
        makePlantGroup(''),
        makePlantGroup(null),
        makePlantGroup('Habshan'),
      ],
    });

    await expect(createAssetService(client).listPlantNames()).resolves.toEqual([
      'Ruwais',
      'Habshan',
    ]);
  });

  it('propagates aggregate failures', async () => {
    stubModelViews(client, [assetView]);
    vi.spyOn(client.instances, 'aggregate').mockRejectedValue(new Error('403 Forbidden'));

    await expect(createAssetService(client).listPlantNames()).rejects.toThrow('403 Forbidden');
  });
});

function makePlantGroup(plantName: string | null): AggregatedResultItem {
  const group: Record<string, string> = plantName === null ? {} : { plantName };

  return {
    instanceType: 'node',
    group,
    aggregates: [{ aggregate: 'count', property: 'externalId', value: 1 }],
  };
}

function makeParentGroup(
  parent: { space: string; externalId: string },
  count: number,
): AggregatedResultItem {
  return {
    instanceType: 'node',
    group: { parent },
    aggregates: [{ aggregate: 'count', property: 'externalId', value: count }],
  };
}

import type { CogniteClient } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeNodeInstance, makeQueryResponse, makeViewDefinition } from '../../../__mocks__/cdf';
import { makeOfflineSdkClient, stubModelViews } from '../../../__mocks__/cogniteClient';
import { ASSET_QUERY_LIMIT, ASSET_SEARCH_LIMIT } from '../../../constants/assets';
import { createAssetService } from '../asset';

const assetView = makeViewDefinition('Asset', { name: {} });
const assetReference = {
  type: 'view',
  space: assetView.space,
  externalId: 'Asset',
  version: assetView.version,
};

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

    await createAssetService(client).listAssets('page-2');

    expect(query).toHaveBeenCalledWith(expect.objectContaining({ cursors: { assets: 'page-2' } }));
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

describe('listAssetsByName', () => {
  const NAME_PATH = [assetView.space, `Asset/${assetView.version}`, 'name'];
  const AFTER_EXTERNAL_ID = { range: { property: ['node', 'externalId'], gt: 'FLOC-7' } };

  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
  });

  it('reads the first page sorted by name on the server, one row more than shown', async () => {
    // Arrange
    stubModelViews(client, [assetView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    // Act
    await createAssetService(client).listAssetsByName(20);

    // Assert
    expect(query).toHaveBeenCalledWith({
      with: {
        assets: {
          nodes: { filter: { hasData: [assetReference] } },
          sort: [
            { property: NAME_PATH, direction: 'ascending', nullsFirst: false },
            { property: ['node', 'externalId'], direction: 'ascending', nullsFirst: false },
          ],
          limit: 21,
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

  it('reads only the rows after the last one shown', async () => {
    // Arrange
    stubModelViews(client, [assetView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    // Act
    await createAssetService(client).listAssetsByName(20, { name: 'Pump', externalId: 'FLOC-7' });

    // Assert
    expect(query.mock.calls[0]?.[0].with.assets).toEqual(
      expect.objectContaining({
        nodes: {
          filter: {
            and: [
              { hasData: [assetReference] },
              {
                or: [
                  { range: { property: NAME_PATH, gt: 'Pump' } },
                  { and: [{ equals: { property: NAME_PATH, value: 'Pump' } }, AFTER_EXTERNAL_ID] },
                  { not: { exists: { property: NAME_PATH } } },
                ],
              },
            ],
          },
        },
      }),
    );
  });

  it('reads on among the assets without a name after the last one shown', async () => {
    stubModelViews(client, [assetView]);
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ assets: [] }));

    await createAssetService(client).listAssetsByName(20, { name: null, externalId: 'FLOC-7' });

    expect(query.mock.calls[0]?.[0].with.assets).toEqual(
      expect.objectContaining({
        nodes: {
          filter: {
            and: [
              { hasData: [assetReference] },
              { and: [{ not: { exists: { property: NAME_PATH } } }, AFTER_EXTERNAL_ID] },
            ],
          },
        },
      }),
    );
  });

  it('keeps the page size and says there are more', async () => {
    stubModelViews(client, [assetView]);
    const nodes = ['FLOC-1', 'FLOC-2', 'FLOC-3'].map((externalId) =>
      makeNodeInstance(assetView, { space: 'instances', externalId }, { name: externalId }),
    );

    vi.spyOn(client.instances, 'query').mockResolvedValue(makeQueryResponse({ assets: nodes }));

    const list = await createAssetService(client).listAssetsByName(2);

    expect(list.items.map((asset) => asset.externalId)).toEqual(['FLOC-1', 'FLOC-2']);
    expect(list.hasMore).toBe(true);
  });

  it('propagates query failures', async () => {
    stubModelViews(client, [assetView]);
    vi.spyOn(client.instances, 'query').mockRejectedValue(new Error('403 Forbidden'));

    await expect(createAssetService(client).listAssetsByName(20)).rejects.toThrow('403 Forbidden');
  });
});

import type { AggregationResponse, CogniteClient } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeViewDefinition } from '../../../__mocks__/cdf';
import { makeOfflineSdkClient, stubModelViews } from '../../../__mocks__/cogniteClient';
import { createAssetSiteService } from '../assetSites';

const assetView = makeViewDefinition('Asset', { plantName: {} }, 'v1', 'sp-model');

describe('listSites', () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
    stubModelViews(client, [assetView]);
  });

  it('groups the Asset view by plant, as many groups as the API gives', async () => {
    const aggregate = vi.spyOn(client.instances, 'aggregate').mockResolvedValue(makeGroups([]));

    await createAssetSiteService(client).listSites();

    expect(aggregate).toHaveBeenCalledWith({
      view: { type: 'view', space: 'sp-model', externalId: 'Asset', version: 'v1' },
      instanceType: 'node',
      groupBy: ['plantName'],
      aggregates: [{ count: { property: 'externalId' } }],
      limit: 1000,
    });
  });

  it('lists each plant once, by name', async () => {
    vi.spyOn(client.instances, 'aggregate').mockResolvedValue(
      makeGroups(['South Plant', 'Ruwais', 'North Plant']),
    );

    await expect(createAssetSiteService(client).listSites()).resolves.toEqual([
      'North Plant',
      'Ruwais',
      'South Plant',
    ]);
  });

  it('leaves out a group without a plant name', async () => {
    vi.spyOn(client.instances, 'aggregate').mockResolvedValue({
      items: [
        { instanceType: 'node', group: {}, aggregates: [{ aggregate: 'count', value: 3 }] },
        ...makeGroups(['Ruwais']).items,
      ],
    });

    await expect(createAssetSiteService(client).listSites()).resolves.toEqual(['Ruwais']);
  });

  it('trims names and merges plants that differ only in surrounding spaces', async () => {
    vi.spyOn(client.instances, 'aggregate').mockResolvedValue(makeGroups(['Ruwais', ' Ruwais ']));

    await expect(createAssetSiteService(client).listSites()).resolves.toEqual(['Ruwais']);
  });

  it('fails when the Asset view does not exist', async () => {
    stubModelViews(client, []);

    await expect(createAssetSiteService(client).listSites()).rejects.toThrow(
      'The Asset view was not found',
    );
  });
});

function makeGroups(plants: string[]): AggregationResponse {
  return {
    items: plants.map((plant) => ({
      instanceType: 'node',
      group: { plantName: plant },
      aggregates: [{ aggregate: 'count', value: 1 }],
    })),
  };
}

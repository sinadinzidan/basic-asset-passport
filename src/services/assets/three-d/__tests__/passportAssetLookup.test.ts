import type { CogniteClient } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeNodeInstance, makeQueryResponse, makeViewDefinition } from '../../../../__mocks__/cdf';
import { makeOfflineSdkClient, stubModelViews } from '../../../../__mocks__/cogniteClient';
import { createPassportAssetLookupService } from '../passportAssetLookup';

const assetView = makeViewDefinition('Asset', { name: {}, description: {}, plantName: {} });
const reference = {
  space: 'cdm',
  externalId: 'P-101',
  name: 'P-101 Feed pump',
  tags: ['P-101'],
};

describe(createPassportAssetLookupService.name, () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
    stubModelViews(client, [assetView]);
  });

  it('asks for the node with the same space and external ID that has Asset data', async () => {
    // Arrange
    const query = vi
      .spyOn(client.instances, 'query')
      .mockResolvedValue(makeQueryResponse({ asset: [] }));

    vi.spyOn(client.instances, 'search').mockResolvedValue({ items: [] });

    // Act
    await createPassportAssetLookupService(client).findPassportAsset(reference);

    // Assert
    const request = query.mock.calls[0][0];

    expect(request.with.asset).toEqual({
      nodes: {
        filter: {
          and: [
            { equals: { property: ['node', 'space'], value: 'cdm' } },
            { equals: { property: ['node', 'externalId'], value: 'P-101' } },
            {
              hasData: [
                {
                  type: 'view',
                  space: assetView.space,
                  externalId: 'Asset',
                  version: assetView.version,
                },
              ],
            },
          ],
        },
      },
      limit: 1,
    });
    expect(request.select).toEqual({
      asset: {
        sources: [expect.objectContaining({ properties: ['name'] })],
      },
    });
  });

  it('returns the asset with the same instance id without searching', async () => {
    const node = makeNodeInstance(assetView, { space: 'cdm', externalId: 'P-101' }, { name: 'x' });

    vi.spyOn(client.instances, 'query').mockResolvedValue(makeQueryResponse({ asset: [node] }));
    const search = vi.spyOn(client.instances, 'search');

    const found = await createPassportAssetLookupService(client).findPassportAsset(reference);

    expect(found).toEqual({ space: 'cdm', externalId: 'P-101' });
    expect(search).not.toHaveBeenCalled();
  });

  it('falls back to the register asset whose name matches, ignoring case and separators', async () => {
    vi.spyOn(client.instances, 'query').mockResolvedValue(makeQueryResponse({ asset: [] }));
    const search = vi.spyOn(client.instances, 'search').mockResolvedValue({
      items: [
        makeNodeInstance(assetView, { space: 'reg', externalId: 'A-1' }, { name: 'Other pump' }),
        makeNodeInstance(
          assetView,
          { space: 'reg', externalId: 'A-2' },
          { name: 'p101 feed PUMP' },
        ),
      ],
    });

    const found = await createPassportAssetLookupService(client).findPassportAsset(reference);

    expect(search).toHaveBeenCalledWith(expect.objectContaining({ query: 'P-101 Feed pump' }));
    expect(found).toEqual({ space: 'reg', externalId: 'A-2' });
  });

  it('matches the register asset by one of the scene asset tags', async () => {
    vi.spyOn(client.instances, 'query').mockResolvedValue(makeQueryResponse({ asset: [] }));
    vi.spyOn(client.instances, 'search').mockResolvedValue({
      items: [makeNodeInstance(assetView, { space: 'reg', externalId: 'A-2' }, { name: 'p 101' })],
    });

    const found = await createPassportAssetLookupService(client).findPassportAsset({
      ...reference,
      externalId: 'unrelated',
      name: 'Feed pump',
    });

    expect(found).toEqual({ space: 'reg', externalId: 'A-2' });
  });

  it('returns null when nothing in the register matches', async () => {
    vi.spyOn(client.instances, 'query').mockResolvedValue(makeQueryResponse({ asset: [] }));
    vi.spyOn(client.instances, 'search').mockResolvedValue({
      items: [makeNodeInstance(assetView, { space: 'reg', externalId: 'A-1' }, { name: 'Other' })],
    });

    await expect(
      createPassportAssetLookupService(client).findPassportAsset(reference),
    ).resolves.toBeNull();
  });

  it('does not search for a blank name', async () => {
    vi.spyOn(client.instances, 'query').mockResolvedValue(makeQueryResponse({ asset: [] }));
    const search = vi.spyOn(client.instances, 'search');

    const found = await createPassportAssetLookupService(client).findPassportAsset({
      ...reference,
      name: '  ',
    });

    expect(found).toBeNull();
    expect(search).not.toHaveBeenCalled();
  });

  it('fails when the register cannot be read', async () => {
    vi.spyOn(client.instances, 'query').mockRejectedValue(new Error('403 Forbidden'));

    await expect(
      createPassportAssetLookupService(client).findPassportAsset(reference),
    ).rejects.toThrow('403 Forbidden');
  });
});

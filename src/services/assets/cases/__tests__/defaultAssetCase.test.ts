import type { CogniteClient } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeOfflineSdkClient } from '../../../../__mocks__/cogniteClient';
import { createDefaultAssetCaseService } from '../defaultAssetCase';

const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-DEFAULT' };
const RANGE_START = Date.parse('2026-11-01T00:00:00.000Z');
const RANGE_END = Date.parse('2026-11-02T00:00:00.000Z');

describe(createDefaultAssetCaseService.name, () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
    vi.spyOn(client.profiles, 'me').mockResolvedValue({
      userIdentifier: 'user-1',
      displayName: 'Sam Operator',
      lastUpdatedTime: 0,
    });
  });

  it('keeps cases in memory, shared between services, without touching the data model', async () => {
    // Arrange
    const upsert = vi.spyOn(client.instances, 'upsert');
    const query = vi.spyOn(client.instances, 'query');

    // Act
    await createDefaultAssetCaseService(client).createAssetCase(assetIdentifier, {
      title: 'Pressure spike',
      description: '',
      assignee: 'Kim Lee',
      timeseries: [{ space: 'ts-space', externalId: 'PI.1' }],
      rangeStart: RANGE_START,
      rangeEnd: RANGE_END,
    });
    const list = await createDefaultAssetCaseService(client).listAssetCases(assetIdentifier);

    // Assert
    expect(list.items).toHaveLength(1);
    expect(list.items[0]?.author).toBe('Sam Operator');
    expect(upsert).not.toHaveBeenCalled();
    expect(query).not.toHaveBeenCalled();
  });

  it('saves a case without an author when the profile cannot be read', async () => {
    // Arrange
    vi.mocked(client.profiles.me).mockRejectedValue(new Error('No profile'));
    const otherAsset = { space: 'asset-space', externalId: 'FLOC-NO-AUTHOR' };

    // Act
    await createDefaultAssetCaseService(client).createAssetCase(otherAsset, {
      title: 'Pressure drop',
      description: '',
      assignee: 'Kim Lee',
      timeseries: [{ space: 'ts-space', externalId: 'PI.2' }],
      rangeStart: RANGE_START,
      rangeEnd: RANGE_END,
    });
    const list = await createDefaultAssetCaseService(client).listAssetCases(otherAsset);

    // Assert
    expect(list.items[0]?.author).toBeNull();
  });
});

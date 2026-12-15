import type { CogniteClient } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeOfflineSdkClient } from '../../../../__mocks__/cogniteClient';
import { createDefaultAssetCaseService, readProfileName } from '../defaultAssetCase';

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
});

describe(readProfileName.name, () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
  });

  it('reads the display name', async () => {
    vi.spyOn(client.profiles, 'me').mockResolvedValue({
      userIdentifier: 'user-1',
      displayName: ' Sam Operator ',
      lastUpdatedTime: 0,
    });

    expect(await readProfileName(client)).toBe('Sam Operator');
  });

  it('falls back to the email when there is no display name', async () => {
    vi.spyOn(client.profiles, 'me').mockResolvedValue({
      userIdentifier: 'user-1',
      email: 'sam@example.test',
      lastUpdatedTime: 0,
    });

    expect(await readProfileName(client)).toBe('sam@example.test');
  });

  it('is empty when the profile has no name', async () => {
    vi.spyOn(client.profiles, 'me').mockResolvedValue({
      userIdentifier: 'user-1',
      lastUpdatedTime: 0,
    });

    expect(await readProfileName(client)).toBeNull();
  });

  it('is empty when the profile cannot be read', async () => {
    vi.spyOn(client.profiles, 'me').mockRejectedValue(new Error('No profile'));

    expect(await readProfileName(client)).toBeNull();
  });
});

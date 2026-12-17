import type { CogniteClient } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeOfflineSdkClient } from '../../__mocks__/cogniteClient';
import { readProfileAuthor } from '../readProfileAuthor';

describe(readProfileAuthor.name, () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient();
  });

  it('reads the trimmed display name with the user identifier', async () => {
    vi.spyOn(client.profiles, 'me').mockResolvedValue({
      userIdentifier: 'user-1',
      displayName: ' Sam Operator ',
      lastUpdatedTime: 0,
    });

    expect(await readProfileAuthor(client)).toEqual({
      name: 'Sam Operator',
      userIdentifier: 'user-1',
    });
  });

  it('falls back to the email when there is no display name', async () => {
    vi.spyOn(client.profiles, 'me').mockResolvedValue({
      userIdentifier: 'user-1',
      email: 'sam@example.test',
      lastUpdatedTime: 0,
    });

    expect(await readProfileAuthor(client)).toEqual({
      name: 'sam@example.test',
      userIdentifier: 'user-1',
    });
  });

  it('is empty when the profile has no name', async () => {
    vi.spyOn(client.profiles, 'me').mockResolvedValue({
      userIdentifier: 'user-1',
      lastUpdatedTime: 0,
    });

    expect(await readProfileAuthor(client)).toBeNull();
  });

  it('is empty when the profile cannot be read', async () => {
    vi.spyOn(client.profiles, 'me').mockRejectedValue(new Error('No profile'));

    expect(await readProfileAuthor(client)).toBeNull();
  });
});

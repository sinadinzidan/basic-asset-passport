import type { CogniteClient } from '@cognite/sdk';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeOfflineSdkClient } from '../../../../__mocks__/cogniteClient';
import { QueuedTaskRunner } from '../../../../lib/queuedTaskRunner';
import { createThreeDContext } from '../threeDContext';

describe(createThreeDContext.name, () => {
  let client: CogniteClient;

  beforeEach(() => {
    client = makeOfflineSdkClient('my-project');
  });

  it('exposes the project of the client', () => {
    expect(createThreeDContext(client).project).toBe('my-project');
  });

  it('passes an instance query on to the client and gives back its answer', async () => {
    // Arrange
    const answer = { items: {}, nextCursor: {} };
    const query = vi.spyOn(client.instances, 'query').mockResolvedValue(answer);
    const request = { with: {}, select: {} };

    // Act
    const result = await createThreeDContext(client).instances.query(request);

    // Assert
    expect(result).toBe(answer);
    expect(query).toHaveBeenCalledExactlyOnceWith(request);
  });

  it('passes a view lookup on to the client', async () => {
    const answer = { items: [] };
    const retrieve = vi.spyOn(client.views, 'retrieve').mockResolvedValue(answer);
    const views = [{ space: 'scene', externalId: 'SceneConfiguration', version: 'v1' }];

    await expect(createThreeDContext(client).views.retrieve(views)).resolves.toBe(answer);
    expect(retrieve).toHaveBeenCalledExactlyOnceWith(views);
  });

  it('passes a node lookup on to the client', async () => {
    const retrieve = vi.spyOn(client.revisions3D, 'retrieve3DNodes').mockResolvedValue([]);

    await createThreeDContext(client).revisions3D.retrieve3DNodes(1, 2, [{ id: 3 }]);

    expect(retrieve).toHaveBeenCalledExactlyOnceWith(1, 2, [{ id: 3 }]);
  });

  it('reads every page of the asset mappings as one call of the client', async () => {
    // Arrange
    const mappings = [{ nodeId: 5, treeIndex: 1, subtreeSize: 1, assetId: 9 }];
    const autoPagingToArray = vi.fn(() => Promise.resolve(mappings));
    const list = vi.spyOn(client.assetMappings3D, 'list').mockReturnValue({
      autoPagingToArray,
    } as Partial<ReturnType<CogniteClient['assetMappings3D']['list']>> as ReturnType<
      CogniteClient['assetMappings3D']['list']
    >);
    const scope = { limit: 1000, getDmsInstances: true };

    // Act
    const result = await createThreeDContext(client)
      .assetMappings3D.list(1, 2, scope)
      .autoPagingToArray({ limit: 10 });

    // Assert
    expect(result).toBe(mappings);
    expect(list).toHaveBeenCalledExactlyOnceWith(1, 2, scope);
    expect(autoPagingToArray).toHaveBeenCalledExactlyOnceWith({ limit: 10 });
  });

  it('passes a failure of the client on', async () => {
    vi.spyOn(client.instances, 'list').mockRejectedValue(new Error('no access'));

    await expect(
      createThreeDContext(client).instances.list({ instanceType: 'node' }),
    ).rejects.toThrow('no access');
  });

  it('holds a call back while the runner is full', async () => {
    // Arrange
    const runner = new QueuedTaskRunner(1);
    let release: () => void = () => {};
    const blocker = runner.schedule(
      () =>
        new Promise<void>((resolve) => {
          release = resolve;
        }),
    );
    const retrieve = vi.spyOn(client.views, 'retrieve').mockResolvedValue({ items: [] });

    // Act
    const pending = createThreeDContext(client, runner).views.retrieve([]);

    await Promise.resolve();

    // Assert
    expect(retrieve).not.toHaveBeenCalled();
    release();
    await blocker;
    await pending;
    expect(retrieve).toHaveBeenCalledOnce();
  });

  it('runs the animation frames of the window', () => {
    const requestAnimationFrame = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(7);
    const cancelAnimationFrame = vi.spyOn(window, 'cancelAnimationFrame').mockReturnValue();
    const { frames } = createThreeDContext(client);
    const callback = vi.fn();

    const handle = frames.request(callback);

    frames.cancel(handle);

    expect(handle).toBe(7);
    expect(requestAnimationFrame).toHaveBeenCalledExactlyOnceWith(callback);
    expect(cancelAnimationFrame).toHaveBeenCalledExactlyOnceWith(7);
  });
});

import type { Reveal3DResourceHandle } from '@cognite/reveal-widget';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { PLATFORM_MODEL } from '../../../../__mocks__/threeD';
import type { WidgetResourceController } from '../../types/revealWidget';
import { createWidgetControllerSession } from '../widgetControllerSession';

describe(createWidgetControllerSession.name, () => {
  let handle: Reveal3DResourceHandle;
  let controller: WidgetResourceController;

  beforeEach(() => {
    handle = makeHandle();
    controller = { addResource: vi.fn(() => Promise.resolve(handle)) };
  });

  it('adds a scene by its data-model identifier', async () => {
    const session = createWidgetControllerSession(controller);

    await expect(session.addScene({ space: 'scene', externalId: 'platform' })).resolves.toBe(
      handle,
    );
    expect(controller.addResource).toHaveBeenCalledWith({
      type: 'scene',
      space: 'scene',
      externalId: 'platform',
    });
  });

  it('adds a classic CAD model by its model and revision', async () => {
    const session = createWidgetControllerSession(controller);

    await session.addCadModel(PLATFORM_MODEL);

    expect(controller.addResource).toHaveBeenCalledWith({
      type: 'cad',
      sourceType: 'classic',
      modelId: PLATFORM_MODEL.modelId,
      revisionId: PLATFORM_MODEL.revisionId,
    });
  });

  it('removes a released handle once', async () => {
    const session = createWidgetControllerSession(controller);
    const added = await session.addCadModel(PLATFORM_MODEL);

    session.release(added);
    session.release(added);

    expect(handle.remove).toHaveBeenCalledTimes(1);
  });

  it('removes every handle it still holds when disposed', async () => {
    const other = makeHandle();

    vi.mocked(controller.addResource).mockResolvedValueOnce(handle).mockResolvedValueOnce(other);

    const session = createWidgetControllerSession(controller);

    await session.addScene({ space: 'scene', externalId: 'platform' });
    await session.addCadModel(PLATFORM_MODEL);
    session.dispose();

    expect(handle.remove).toHaveBeenCalledTimes(1);
    expect(other.remove).toHaveBeenCalledTimes(1);
  });

  it('removes a resource that finishes loading after the session was disposed', async () => {
    let resolveAdd: (value: Reveal3DResourceHandle) => void = () => undefined;

    vi.mocked(controller.addResource).mockReturnValue(
      new Promise((resolve) => {
        resolveAdd = resolve;
      }),
    );

    const session = createWidgetControllerSession(controller);
    const pending = session.addCadModel(PLATFORM_MODEL);

    session.dispose();
    resolveAdd(handle);
    await pending;

    expect(handle.remove).toHaveBeenCalledTimes(1);
  });
});

function makeHandle(): Reveal3DResourceHandle {
  return { remove: vi.fn(() => true) };
}

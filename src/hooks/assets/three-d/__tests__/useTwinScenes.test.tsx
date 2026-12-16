import { focusManager } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { makeTwinScene } from '../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import { SCENE_LIST_STALE_TIME_MS } from '../../../../constants/threeD';
import { useTwinScenes } from '../useTwinScenes';

describe(useTwinScenes.name, () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('is pending until the scenes arrive', async () => {
    const wrapper = makeThreeDWrapper({
      sceneRepository: { listScenes: vi.fn(() => Promise.resolve([])) },
    });

    const { result } = renderHook(() => useTwinScenes(), { wrapper });

    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it("gives the project's scenes", async () => {
    const scene = makeTwinScene();
    const wrapper = makeThreeDWrapper({
      sceneRepository: { listScenes: vi.fn(() => Promise.resolve([scene])) },
    });

    const { result } = renderHook(() => useTwinScenes(), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual([scene]));
  });

  it('gives the error when the scenes cannot be read', async () => {
    const wrapper = makeThreeDWrapper({
      sceneRepository: { listScenes: vi.fn(() => Promise.reject(new Error('Forbidden'))) },
    });

    const { result } = renderHook(() => useTwinScenes(), { wrapper });

    await waitFor(() => expect(result.current.error?.message).toBe('Forbidden'));
    expect(result.current.isError).toBe(true);
  });

  it('reads the scenes again on return to the app once the list is stale', async () => {
    // Arrange
    vi.useFakeTimers({ toFake: ['Date'] });
    const kept = makeTwinScene({ name: 'Ruwais' });
    const deleted = makeTwinScene({ name: 'Old scene' });
    const listScenes = vi.fn().mockResolvedValueOnce([kept, deleted]).mockResolvedValueOnce([kept]);
    const wrapper = makeThreeDWrapper({ sceneRepository: { listScenes } });
    const { result } = renderHook(() => useTwinScenes(), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual([kept, deleted]));

    // Act
    vi.setSystemTime(Date.now() + SCENE_LIST_STALE_TIME_MS + 1);
    returnToApp();

    // Assert
    await waitFor(() => expect(result.current.data).toEqual([kept]));
    expect(listScenes).toHaveBeenCalledTimes(2);
  });

  it('keeps the scenes it read within the last minute on return to the app', async () => {
    const listScenes = vi.fn(() => Promise.resolve([makeTwinScene()]));
    const wrapper = makeThreeDWrapper({ sceneRepository: { listScenes } });
    const { result } = renderHook(() => useTwinScenes(), { wrapper });

    await waitFor(() => expect(result.current.isPending).toBe(false));
    returnToApp();

    expect(listScenes).toHaveBeenCalledTimes(1);
  });
});

function returnToApp(): void {
  act(() => {
    focusManager.setFocused(false);
    focusManager.setFocused(true);
  });
}

import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeTwinScene } from '../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import { useTwinScenes } from '../useTwinScenes';

describe(useTwinScenes.name, () => {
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
});

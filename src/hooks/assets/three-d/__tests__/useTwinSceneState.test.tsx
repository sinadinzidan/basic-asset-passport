import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoreApi } from 'zustand';

import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeTwinScene, makeTwinSceneModel, PLATFORM_MODEL } from '../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import type { SceneRepository } from '../../../../services/assets/three-d/sceneRepository';
import type { ThreeDModelRepository } from '../../../../services/assets/three-d/threeDModelRepository';
import type { NavigationState, NavigationStore } from '../../../../types/navigation';
import type { TwinAsset } from '../../../../types/twin';
import { useTwinSceneState } from '../useTwinSceneState';

const PLATFORM = makeTwinScene({ models: [makeTwinSceneModel(PLATFORM_MODEL)] });
const STATION = makeTwinScene({
  key: 'scene:station',
  instanceId: { space: 'scene', externalId: 'station' },
  name: 'Station',
  models: [makeTwinSceneModel({ modelId: 33, revisionId: 333 })],
});
const PUMP: TwinAsset = {
  assetKey: 'reg:FLOC-1',
  name: 'Export pump',
  metadata: [],
  nodeId: 61,
  treeIndex: 110,
  subtreeSize: 10,
  mappedNodeCount: 1,
};

describe(useTwinSceneState.name, () => {
  let sceneRepository: SceneRepository;
  let modelRepository: ThreeDModelRepository;
  let store: StoreApi<NavigationStore>;

  beforeEach(() => {
    sceneRepository = { listScenes: vi.fn(() => Promise.resolve([PLATFORM, STATION])) };
    modelRepository = {
      loadContext: vi.fn(() =>
        Promise.resolve({
          assets: [PUMP],
          mappings: [{ assetKey: PUMP.assetKey, nodeId: 61, treeIndex: 110, subtreeSize: 10 }],
        }),
      ),
    };
  });

  it('is loading while the scenes and their assets load', () => {
    const { result } = renderState();

    expect(result.current.isLoadingScenes).toBe(true);
    expect(result.current.isLoadingAssets).toBe(true);
    expect(result.current.scene).toBeUndefined();
  });

  it('opens the saved scene and reads the assets of its models with their revision', async () => {
    const { result } = renderState({ twinScene: STATION.key });

    await waitFor(() => expect(result.current.isLoadingAssets).toBe(false));

    expect(result.current.scene?.name).toBe('Station');
    expect(result.current.context.assets).toEqual([{ ...PUMP, revisionId: 333 }]);
  });

  it('saves another scene and leaves the open one as it is', async () => {
    const { result } = renderState();

    await waitFor(() => expect(result.current.scene?.key).toBe(PLATFORM.key));
    act(() => result.current.selectScene(PLATFORM.key));

    expect(store.getState().navigationState.twinScene).toBeUndefined();

    act(() => result.current.selectScene(STATION.key));

    expect(store.getState().navigationState.twinScene).toBe(STATION.key);
  });

  it('switches X-ray in the navigation state', () => {
    const { result } = renderState();

    act(() => result.current.toggleGhost());

    expect(result.current.isGhosted).toBe(true);
  });

  it('names the asset under the pointer', async () => {
    const { result } = renderState();

    await waitFor(() => expect(result.current.isLoadingAssets).toBe(false));

    expect(result.current.resolveHover(111, 112)).toEqual({
      revisionId: 111,
      from: 110,
      count: 10,
      label: 'Export pump',
    });
  });

  it('says when the project has no scenes', async () => {
    vi.mocked(sceneRepository.listScenes).mockResolvedValue([]);

    const { result } = renderState();

    await waitFor(() => expect(result.current.isSceneListEmpty).toBe(true));
    expect(result.current.isSceneModelListEmpty).toBe(false);
  });

  it('says when the open scene has no model', async () => {
    vi.mocked(sceneRepository.listScenes).mockResolvedValue([{ ...PLATFORM, models: [] }]);

    const { result } = renderState();

    await waitFor(() => expect(result.current.isSceneModelListEmpty).toBe(true));
    expect(result.current.isLoadingAssets).toBe(false);
  });

  it('reports scenes that cannot be listed', async () => {
    vi.mocked(sceneRepository.listScenes).mockRejectedValue(new Error('Forbidden'));

    const { result } = renderState();

    await waitFor(() => expect(result.current.hasScenesFailed).toBe(true));
    expect(result.current.scenesError?.message).toBe('Forbidden');
  });

  it('reports assets that cannot be read', async () => {
    vi.mocked(modelRepository.loadContext).mockRejectedValue(new Error('403 Forbidden'));

    const { result } = renderState();

    await waitFor(() => expect(result.current.hasAssetsFailed).toBe(true));
    expect(result.current.assetsError?.message).toBe('403 Forbidden');
  });

  function renderState(navigationState: Partial<NavigationState> = {}) {
    store = makeNavigationStore(navigationState);

    return renderHook(() => useTwinSceneState(), {
      wrapper: makeThreeDWrapper({ sceneRepository, modelRepository, store }),
    });
  }
});

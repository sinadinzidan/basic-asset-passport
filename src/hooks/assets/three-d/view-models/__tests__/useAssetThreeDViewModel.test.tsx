import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoreApi } from 'zustand';

import { makeInstanceDetails } from '../../../../../__mocks__/assets';
import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import { makeTwinScene, makeTwinSceneModel, PLATFORM_MODEL } from '../../../../../__mocks__/threeD';
import { makeThreeDWrapper } from '../../../../../__mocks__/ThreeDTestWrapper';
import type { SceneRepository } from '../../../../../services/assets/three-d/sceneRepository';
import type { ThreeDModelRepository } from '../../../../../services/assets/three-d/threeDModelRepository';
import type { AssetInstanceDetails } from '../../../../../types/asset';
import type { NavigationStore } from '../../../../../types/navigation';
import type { TwinAsset } from '../../../../../types/twin';
import { useAssetThreeDViewModel } from '../useAssetThreeDViewModel';

const PLATFORM = makeTwinScene({ models: [makeTwinSceneModel(PLATFORM_MODEL)] });
const STATION = makeTwinScene({
  key: 'scene:station',
  instanceId: { space: 'scene', externalId: 'station' },
  name: 'Station',
  models: [makeTwinSceneModel({ modelId: 33, revisionId: 333 })],
});

describe(useAssetThreeDViewModel.name, () => {
  let sceneRepository: SceneRepository;
  let modelRepository: ThreeDModelRepository;
  let store: StoreApi<NavigationStore> = makeNavigationStore();

  beforeEach(() => {
    sceneRepository = { listScenes: vi.fn(() => Promise.resolve([PLATFORM, STATION])) };
    modelRepository = {
      loadContext: vi.fn(() =>
        Promise.resolve({
          assets: [
            buildAsset('reg:FLOC-1', 'Export pump', 61, 110, 10),
            buildAsset('other:x', 'V-101', 62, 300, 20),
          ],
          mappings: [
            { assetKey: 'reg:FLOC-1', nodeId: 61, treeIndex: 110, subtreeSize: 10 },
            { assetKey: 'other:x', nodeId: 62, treeIndex: 300, subtreeSize: 20 },
          ],
        }),
      ),
    };
  });

  it('is loading while the scenes and their assets load', () => {
    const { result } = renderViewModel(ASSET);

    expect(result.current.isLoading).toBe(true);
    expect(result.current.selectedNode).toBeUndefined();
  });

  it('selects the scene node of the asset so the viewer zooms to and highlights it', async () => {
    const { result } = renderViewModel(ASSET);

    await waitFor(() => expect(result.current.sceneAsset).toBeDefined());

    expect(result.current.scene?.name).toBe('Offshore platform');
    expect(result.current.selectedNode).toEqual({ revisionId: 111, nodeId: 61 });
    expect(result.current.sceneAsset?.name).toBe('Export pump');
    expect(result.current.isOutsideScene).toBe(false);
  });

  it('finds the asset by name when it is not the same instance as the scene asset', async () => {
    const { result } = renderViewModel(
      makeInstanceDetails({
        space: 'elsewhere',
        externalId: 'FLOC-9',
        properties: [{ identifier: 'name', label: 'Name', value: 'V-101' }],
      }),
    );

    await waitFor(() =>
      expect(result.current.selectedNode).toEqual({ revisionId: 111, nodeId: 62 }),
    );
  });

  it('says so when the asset is not in the open scene', async () => {
    const { result } = renderViewModel(
      makeInstanceDetails({ space: 'reg', externalId: 'FLOC-404', properties: [] }),
    );

    await waitFor(() => expect(result.current.isOutsideScene).toBe(true));

    expect(result.current.selectedNode).toBeUndefined();
  });

  it('opens another scene and saves it as the 3D view does', async () => {
    const { result } = renderViewModel(ASSET);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.selectScene(STATION.key));

    expect(store.getState().navigationState.twinScene).toBe(STATION.key);
    await waitFor(() => expect(result.current.scene?.name).toBe('Station'));
  });

  it('switches X-ray', async () => {
    const { result } = renderViewModel(ASSET);

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => result.current.toggleGhost());

    expect(result.current.isGhosted).toBe(true);
  });

  it('shows the scenes error', async () => {
    sceneRepository = { listScenes: vi.fn(() => Promise.reject(new Error('Forbidden'))) };

    const { result } = renderViewModel(ASSET);

    await waitFor(() => expect(result.current.scenesError?.message).toBe('Forbidden'));
    expect(result.current.isLoading).toBe(false);
  });

  it('reports a project with no scenes', async () => {
    sceneRepository = { listScenes: vi.fn(() => Promise.resolve([])) };

    const { result } = renderViewModel(ASSET);

    await waitFor(() => expect(result.current.isSceneListEmpty).toBe(true));
  });

  function renderViewModel(asset: AssetInstanceDetails) {
    store = makeNavigationStore({
      selectedAsset: { space: asset.space, externalId: asset.externalId },
    });
    const wrapper = makeThreeDWrapper({
      sceneRepository,
      modelRepository,
      assetDetailsService: { getAssetDetails: () => Promise.resolve(asset) },
      store,
    });

    return renderHook(() => useAssetThreeDViewModel(), { wrapper });
  }
});

const ASSET = makeInstanceDetails({
  space: 'reg',
  externalId: 'FLOC-1',
  properties: [{ identifier: 'name', label: 'Name', value: 'Export pump' }],
});

function buildAsset(
  assetKey: string,
  name: string,
  nodeId: number,
  treeIndex: number,
  subtreeSize: number,
): TwinAsset {
  return {
    assetKey,
    name,
    metadata: [],
    nodeId,
    treeIndex,
    subtreeSize,
    mappedNodeCount: 1,
  };
}

import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { StoreApi } from 'zustand';

import { makeAssetListItem, makeInstanceDetails } from '../../../../../__mocks__/assets';
import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import {
  makeTwinScene,
  makeTwinSceneModel,
  PLATFORM_MODEL,
  UTILITIES_MODEL,
} from '../../../../../__mocks__/threeD';
import {
  makeThreeDWrapper,
  type ThreeDTestOptions,
} from '../../../../../__mocks__/ThreeDTestWrapper';
import { FindAssetStatus } from '../../../../../enums/findAssetStatus';
import type { AssetDetailsService } from '../../../../../services/assets/assetDetails';
import type { SceneRepository } from '../../../../../services/assets/three-d/sceneRepository';
import type { ThreeDModelRepository } from '../../../../../services/assets/three-d/threeDModelRepository';
import type { NavigationState, NavigationStore } from '../../../../../types/navigation';
import type { TwinAsset } from '../../../../../types/twin';
import type { SceneCriticalityService } from '../../useSceneCriticalityPins';
import { useThreeDViewModel } from '../useThreeDViewModel';

const OFFSHORE_PLATFORM = makeTwinScene({
  models: [makeTwinSceneModel(PLATFORM_MODEL), makeTwinSceneModel(UTILITIES_MODEL)],
});
const COMPRESSOR_STATION = makeTwinScene({
  key: 'scene:compressor',
  instanceId: { space: 'scene', externalId: 'compressor' },
  name: 'Compressor station',
  models: [makeTwinSceneModel({ modelId: 33, revisionId: 333 })],
});
const SCENES = [OFFSHORE_PLATFORM, COMPRESSOR_STATION];

describe(useThreeDViewModel.name, () => {
  let sceneRepository: SceneRepository;
  let modelRepository: ThreeDModelRepository;
  let assetDetailsService: AssetDetailsService;
  let criticalityService: SceneCriticalityService;
  let store: StoreApi<NavigationStore>;

  beforeEach(() => {
    sceneRepository = { listScenes: vi.fn(() => Promise.resolve(SCENES)) };
    modelRepository = {
      loadContext: vi.fn(() =>
        Promise.resolve({
          assets: [
            buildAsset('1', 'Export pump skid', 60, 100, 50),
            buildAsset('2', 'P-201A', 61, 110, 10),
            buildAsset('3', 'V-101', 62, 300, 20, 'Inlet separator'),
          ],
          mappings: [
            { assetKey: '1', nodeId: 60, treeIndex: 100, subtreeSize: 50 },
            { assetKey: '2', nodeId: 61, treeIndex: 110, subtreeSize: 10 },
            { assetKey: '3', nodeId: 62, treeIndex: 300, subtreeSize: 20 },
          ],
        }),
      ),
    };
    criticalityService = {
      listHighCriticalityAssets: vi.fn(() =>
        Promise.resolve([makeAssetListItem({ externalId: 'FLOC-61', name: 'P-201A' })]),
      ),
    };
    assetDetailsService = {
      getAssetDetails: vi.fn(() =>
        Promise.resolve(
          makeInstanceDetails({
            externalId: 'FLOC-9',
            properties: [{ identifier: 'name', label: 'Name', value: 'Inlet separator' }],
          }),
        ),
      ),
    };
  });

  function renderViewModel(navigationState: Partial<NavigationState> = {}) {
    store = makeNavigationStore(navigationState);
    const wrapper: ComponentType<{ children: ReactNode }> = makeThreeDWrapper({
      sceneRepository,
      modelRepository,
      assetDetailsService,
      criticalityService,
      passportAssetLookup: {
        findPassportAsset: () => Promise.resolve({ space: 'reg', externalId: 'A-60' }),
      },
      store,
    } satisfies ThreeDTestOptions);

    return renderHook(() => useThreeDViewModel(), { wrapper });
  }

  it('opens the first scene by name and loads the assets of every model in it', async () => {
    // Arrange
    const { result } = renderViewModel();

    expect(result.current.isLoadingScenes).toBe(true);
    expect(result.current.isLoadingAssets).toBe(true);
    expect(result.current.scene).toBeUndefined();

    // Act
    await waitFor(() => expect(result.current.assetCount).toBe(6));

    // Assert
    expect(result.current.scenes.map((scene) => scene.name)).toEqual([
      'Offshore platform',
      'Compressor station',
    ]);
    expect(result.current.scene?.name).toBe('Offshore platform');
    expect(modelRepository.loadContext).toHaveBeenCalledWith(PLATFORM_MODEL);
    expect(modelRepository.loadContext).toHaveBeenCalledWith(UTILITIES_MODEL);
  });

  it('opens the scene saved in the navigation state', async () => {
    const { result } = renderViewModel({ twinScene: COMPRESSOR_STATION.key });

    await waitFor(() => expect(result.current.scene?.name).toBe('Compressor station'));
    await waitFor(() => expect(result.current.assetCount).toBe(3));
    expect(modelRepository.loadContext).not.toHaveBeenCalledWith(PLATFORM_MODEL);
  });

  it('falls back to the first scene when the saved scene no longer exists', async () => {
    const { result } = renderViewModel({ twinScene: 'scene:gone' });

    await waitFor(() => expect(result.current.scene?.name).toBe('Offshore platform'));
  });

  it('opens another scene, saves it and clears the pick', async () => {
    // Arrange
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assetCount).toBe(6));
    act(() => result.current.pickAsset(result.current.assets[0]));

    // Act
    act(() => result.current.selectScene(COMPRESSOR_STATION.key));

    // Assert
    expect(result.current.scene?.key).toBe(COMPRESSOR_STATION.key);
    expect(result.current.selectedNode).toBeUndefined();
    expect(store.getState().navigationState).toEqual({
      selectedAsset: null,
      activeAssetTab: expect.anything(),
      twinScene: COMPRESSOR_STATION.key,
    });
    await waitFor(() =>
      expect(modelRepository.loadContext).toHaveBeenCalledWith({ modelId: 33, revisionId: 333 }),
    );
  });

  it('keeps the pick when the scene it is in is chosen again', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assetCount).toBe(6));
    act(() => result.current.pickAsset(result.current.assets[0]));

    act(() => result.current.selectScene(OFFSHORE_PLATFORM.key));

    expect(result.current.selectedNode).toBeDefined();
  });

  it('reports scenes that cannot be listed and retries them', async () => {
    // Arrange
    vi.mocked(sceneRepository.listScenes).mockRejectedValueOnce(new Error('403 Forbidden'));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.scenesError?.message).toBe('403 Forbidden'));
    expect(result.current.isLoadingAssets).toBe(false);

    // Act
    act(() => result.current.retryScenes());

    // Assert
    await waitFor(() => expect(result.current.scene?.name).toBe('Offshore platform'));
  });

  it('reports a retry of the scenes while it runs', async () => {
    vi.mocked(sceneRepository.listScenes)
      .mockRejectedValueOnce(new Error('403 Forbidden'))
      .mockReturnValueOnce(new Promise(() => {}));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.scenesError).toBeDefined());
    expect(result.current.isRetryingScenes).toBe(false);

    act(() => result.current.retryScenes());

    await waitFor(() => expect(result.current.isRetryingScenes).toBe(true));
  });

  it('says when the project has no scenes, and loads no assets', async () => {
    vi.mocked(sceneRepository.listScenes).mockResolvedValue([]);
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.isLoadingScenes).toBe(false));
    expect(result.current.isSceneListEmpty).toBe(true);
    expect(result.current.isLoadingAssets).toBe(false);
    expect(modelRepository.loadContext).not.toHaveBeenCalled();
  });

  it('says when the chosen scene has no model to show', async () => {
    vi.mocked(sceneRepository.listScenes).mockResolvedValue([{ ...OFFSHORE_PLATFORM, models: [] }]);
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.isSceneModelListEmpty).toBe(true));
    expect(result.current.isLoadingAssets).toBe(false);
    expect(modelRepository.loadContext).not.toHaveBeenCalled();
  });

  it('reports assets that cannot be read and retries them', async () => {
    vi.mocked(modelRepository.loadContext).mockRejectedValueOnce(new Error('403 Forbidden'));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assetsError?.message).toBe('403 Forbidden'));

    act(() => result.current.retryAssets());

    await waitFor(() => expect(result.current.assetCount).toBe(6));
  });

  it('loads node details for the picked asset from its own model', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assetCount).toBe(6));

    act(() =>
      result.current.pickNode({
        revisionId: UTILITIES_MODEL.revisionId,
        nodeId: 9305,
        treeIndex: 305,
      }),
    );

    expect(result.current.selectedNode).toEqual({
      revisionId: UTILITIES_MODEL.revisionId,
      nodeId: 62,
    });
    expect(result.current.pickedAsset?.name).toBe('V-101');
    expect(result.current.pickedModel).toEqual(OFFSHORE_PLATFORM.models[1]);
  });

  it('loads the contextualized assets of every model in the scene', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assetCount).toBe(6));
    expect(result.current.assets.map((asset) => asset.revisionId)).toEqual([
      PLATFORM_MODEL.revisionId,
      PLATFORM_MODEL.revisionId,
      PLATFORM_MODEL.revisionId,
      UTILITIES_MODEL.revisionId,
      UTILITIES_MODEL.revisionId,
      UTILITIES_MODEL.revisionId,
    ]);
    expect(result.current.isLoadingAssets).toBe(false);
  });

  it('hands the asset list the scene and each asset linked in its 3D models once', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.sceneAssets.isPending).toBe(false));

    const keys = result.current.assets.map((asset) => asset.assetKey);

    expect(result.current.sceneAssets.sceneKey).toBe(result.current.scene?.key);
    expect(result.current.sceneAssets.assetKeys).toEqual([...new Set(keys)]);
    expect(result.current.sceneAssets.assetKeys.length).toBeGreaterThan(0);
    expect(result.current.sceneAssets.labels).toEqual(
      expect.arrayContaining([result.current.assets[0]?.name]),
    );
  });

  it('snaps a click on a part to the smallest asset owning it and saves the pick', async () => {
    // Arrange
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assetCount).toBe(6));

    // Act: a bolt at tree index 115 sits inside the pump, which sits inside the skid
    act(() =>
      result.current.pickNode({
        revisionId: PLATFORM_MODEL.revisionId,
        nodeId: 9115,
        treeIndex: 115,
      }),
    );

    // Assert
    expect(result.current.selectedNode).toEqual({
      revisionId: PLATFORM_MODEL.revisionId,
      nodeId: 61,
    });
    expect(result.current.pickedAsset?.name).toBe('P-201A');
    expect(store.getState().navigationState).toMatchObject({
      twinRevisionId: PLATFORM_MODEL.revisionId,
      twinNodeId: 61,
    });
  });

  it('names the asset owning the part under the pointer, and nothing outside every asset', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assetCount).toBe(6));
    expect(result.current.resolveHover(PLATFORM_MODEL.revisionId, 115)?.label).toBe('P-201A');
    expect(result.current.resolveHover(PLATFORM_MODEL.revisionId, 5)).toBeUndefined();
  });

  it('clears the pick on a click outside every asset, as hover lights nothing there', async () => {
    // Arrange
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assetCount).toBe(6));
    act(() =>
      result.current.pickNode({
        revisionId: PLATFORM_MODEL.revisionId,
        nodeId: 61,
        treeIndex: 115,
      }),
    );

    // Act
    act(() =>
      result.current.pickNode({
        revisionId: PLATFORM_MODEL.revisionId,
        nodeId: 5,
        treeIndex: 5,
      }),
    );

    // Assert
    expect(result.current.selectedNode).toBeUndefined();
    expect(result.current.pickedAsset).toBeUndefined();
    expect(store.getState().navigationState).not.toHaveProperty('twinNodeId');
  });

  it('clears the pick when the pick is cleared by the callout', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assetCount).toBe(6));
    act(() => result.current.pickAsset(result.current.assets[0]));

    act(() => result.current.pickNode(undefined));

    expect(result.current.selectedNode).toBeUndefined();
  });

  it('closes the callout of the picked asset', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assetCount).toBe(6));
    act(() => result.current.pickAsset(result.current.assets[0]));

    act(() => result.current.closeCallout());

    expect(result.current.pickedAsset).toBeUndefined();
    expect(store.getState().navigationState.twinNodeId).toBeUndefined();
  });

  it('leaves the shared state alone when there is no callout to close', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.assetCount).toBe(6));
    const before = store.getState().navigationState;

    act(() => result.current.closeCallout());

    expect(store.getState().navigationState).toBe(before);
  });

  it('ignores a saved pick that is not a contextualized asset', async () => {
    const { result } = renderViewModel({
      twinRevisionId: PLATFORM_MODEL.revisionId,
      twinNodeId: 5,
    });

    await waitFor(() => expect(result.current.assetCount).toBe(6));
    expect(result.current.selectedNode).toBeUndefined();
  });

  it('marks the register asset of the picked 3D asset as selected', async () => {
    const { result } = renderViewModel({
      twinRevisionId: PLATFORM_MODEL.revisionId,
      twinNodeId: 60,
    });

    await waitFor(() =>
      expect(result.current.selectedRegisterAsset).toEqual({ space: 'reg', externalId: 'A-60' }),
    );
  });

  it('switches X-ray on and off and saves it', () => {
    const { result } = renderViewModel();

    expect(result.current.isGhosted).toBe(false);

    act(() => result.current.toggleGhost());
    expect(result.current.isGhosted).toBe(true);
    expect(store.getState().navigationState.isTwinGhost).toBe(true);

    act(() => result.current.toggleGhost());
    expect(result.current.isGhosted).toBe(false);
    expect(store.getState().navigationState).not.toHaveProperty('isTwinGhost');
  });

  describe('criticality pins', () => {
    it('pins the high-criticality assets of the scene by default', async () => {
      // Arrange
      const { result } = renderViewModel();

      // Act
      await waitFor(() => expect(result.current.criticalityPins).toHaveLength(1));

      // Assert
      expect(result.current.isCriticalityShown).toBe(true);
      expect(result.current.criticalityPins[0]).toMatchObject({
        key: '111:61',
        revisionId: 111,
        nodeId: 61,
        name: 'P-201A',
        criticality: 'A - High criticality',
      });
      expect(criticalityService.listHighCriticalityAssets).toHaveBeenCalledOnce();
    });

    it('shows no pins and reads nothing while the pins are hidden', async () => {
      const { result } = renderViewModel({ isTwinCriticalityHidden: true });

      await waitFor(() => expect(result.current.assetCount).toBe(6));

      expect(result.current.isCriticalityShown).toBe(false);
      expect(result.current.criticalityPins).toEqual([]);
      expect(criticalityService.listHighCriticalityAssets).not.toHaveBeenCalled();
    });

    it('hides and shows the pins and saves only the hidden state', async () => {
      const { result } = renderViewModel();

      await waitFor(() => expect(result.current.criticalityPins).toHaveLength(1));

      act(() => result.current.toggleCriticality());
      expect(result.current.isCriticalityShown).toBe(false);
      expect(result.current.criticalityPins).toEqual([]);
      expect(store.getState().navigationState.isTwinCriticalityHidden).toBe(true);

      act(() => result.current.toggleCriticality());
      expect(result.current.isCriticalityShown).toBe(true);
      expect(store.getState().navigationState).not.toHaveProperty('isTwinCriticalityHidden');
    });

    it('picks the asset of a pin, like a click on it in the model, and hides its pin', async () => {
      // Arrange
      const { result } = renderViewModel();

      await waitFor(() => expect(result.current.criticalityPins).toHaveLength(1));

      // Act
      act(() => result.current.pickCriticalityPin(result.current.criticalityPins[0]));

      // Assert
      expect(store.getState().navigationState).toMatchObject({
        twinRevisionId: 111,
        twinNodeId: 61,
      });
      expect(result.current.pickedAsset?.name).toBe('P-201A');
      expect(result.current.criticalityPins).toEqual([]);
    });

    it('reports pins that cannot be read and retries them', async () => {
      vi.mocked(criticalityService.listHighCriticalityAssets)
        .mockRejectedValueOnce(new Error('429 Too Many Requests'))
        .mockResolvedValue([makeAssetListItem({ externalId: 'FLOC-61', name: 'P-201A' })]);
      const { result } = renderViewModel();

      await waitFor(() =>
        expect(result.current.criticalityError?.message).toBe('429 Too Many Requests'),
      );
      expect(result.current.criticalityPins).toEqual([]);

      act(() => result.current.retryCriticality());

      await waitFor(() => expect(result.current.criticalityPins).toHaveLength(1));
      expect(result.current.criticalityError).toBeUndefined();
    });

    it('does not report a failure while the pins are hidden', async () => {
      vi.mocked(criticalityService.listHighCriticalityAssets).mockRejectedValue(
        new Error('429 Too Many Requests'),
      );
      const { result } = renderViewModel();

      await waitFor(() => expect(result.current.criticalityError).toBeDefined());
      act(() => result.current.toggleCriticality());

      expect(result.current.criticalityError).toBeUndefined();
    });
  });

  describe('an asset to show in 3D', () => {
    const shown = { space: 'asset-instance-space', externalId: 'FLOC-9' };

    it('waits while the scenes and the assets are loading', async () => {
      vi.mocked(sceneRepository.listScenes).mockReturnValue(new Promise(() => {}));
      const { result } = renderViewModel({ threeDAsset: shown });

      await waitFor(() => expect(result.current.finding?.name).toBe('Inlet separator'));
      expect(result.current.finding).toEqual({
        asset: shown,
        name: 'Inlet separator',
        status: FindAssetStatus.FINDING,
      });
      expect(result.current.selectedRegisterAsset).toEqual(shown);
      expect(result.current.hasSceneView).toBe(false);
      expect(result.current.isFindCardShownAbove).toBe(true);
      expect(store.getState().navigationState.threeDAsset).toEqual(shown);
    });

    it('picks the asset of the scene with the same instance id and stops waiting', async () => {
      // Arrange
      vi.mocked(modelRepository.loadContext).mockResolvedValue({
        assets: [buildAsset('asset-instance-space:FLOC-9', 'Other name', 70, 500, 5)],
        mappings: [
          { assetKey: 'asset-instance-space:FLOC-9', nodeId: 70, treeIndex: 500, subtreeSize: 5 },
        ],
      });

      // Act
      const { result } = renderViewModel({ threeDAsset: shown });

      // Assert
      await waitFor(() =>
        expect(store.getState().navigationState).toMatchObject({
          twinRevisionId: PLATFORM_MODEL.revisionId,
          twinNodeId: 70,
        }),
      );
      expect(store.getState().navigationState).not.toHaveProperty('threeDAsset');
      expect(result.current.pickedAsset?.assetKey).toBe('asset-instance-space:FLOC-9');
      expect(result.current.finding).toBeUndefined();
    });

    it('picks the asset of the scene with the same name when no instance id matches', async () => {
      vi.mocked(assetDetailsService.getAssetDetails).mockResolvedValue(
        makeInstanceDetails({
          properties: [{ identifier: 'name', label: 'Name', value: 'v_101' }],
        }),
      );
      const { result } = renderViewModel({ threeDAsset: shown });

      await waitFor(() => expect(result.current.pickedAsset?.name).toBe('V-101'));
      expect(store.getState().navigationState).not.toHaveProperty('threeDAsset');
    });

    it('picks the asset of the scene with the same tag when the details cannot be read', async () => {
      vi.mocked(assetDetailsService.getAssetDetails).mockRejectedValue(new Error('Forbidden'));
      vi.mocked(modelRepository.loadContext).mockResolvedValue({
        assets: [buildAsset('cdm:A', 'floc-9', 70, 500, 5)],
        mappings: [{ assetKey: 'cdm:A', nodeId: 70, treeIndex: 500, subtreeSize: 5 }],
      });

      const { result } = renderViewModel({ threeDAsset: shown });

      await waitFor(() => expect(result.current.pickedAsset?.assetKey).toBe('cdm:A'));
    });

    it('says the asset is not in the open scene when nothing matches', async () => {
      vi.mocked(assetDetailsService.getAssetDetails).mockResolvedValue(
        makeInstanceDetails({
          properties: [{ identifier: 'name', label: 'Name', value: 'Cooling Water Pump' }],
        }),
      );

      const { result } = renderViewModel({ threeDAsset: shown });

      await waitFor(() =>
        expect(result.current.finding).toEqual({
          asset: shown,
          name: 'Cooling Water Pump',
          status: FindAssetStatus.NOT_FOUND,
        }),
      );
      expect(result.current.selectedNode).toBeUndefined();
      expect(result.current.hasSceneView).toBe(true);
      expect(result.current.isFindCardShownAbove).toBe(false);
      expect(store.getState().navigationState.threeDAsset).toEqual(shown);
    });

    it('names the asset by its external id when its name is unknown', async () => {
      vi.mocked(assetDetailsService.getAssetDetails).mockRejectedValue(new Error('Forbidden'));

      const { result } = renderViewModel({ threeDAsset: shown });

      await waitFor(() => expect(result.current.finding?.name).toBe('FLOC-9'));
    });

    it('says so when the project has no scene at all', async () => {
      vi.mocked(sceneRepository.listScenes).mockResolvedValue([]);

      const { result } = renderViewModel({ threeDAsset: shown });

      await waitFor(() => expect(result.current.finding?.status).toBe(FindAssetStatus.NOT_FOUND));
    });

    it('stops looking when the search is closed', async () => {
      vi.mocked(modelRepository.loadContext).mockResolvedValue({ assets: [], mappings: [] });
      const { result } = renderViewModel({ threeDAsset: shown });

      await waitFor(() => expect(result.current.finding).toBeDefined());
      act(() => result.current.closeFinding());

      expect(result.current.finding).toBeUndefined();
      expect(store.getState().navigationState).not.toHaveProperty('threeDAsset');
      expect(store.getState().navigationState).not.toHaveProperty('assetsView');
    });

    it('opens the asset page of the asset that is not in the scene', async () => {
      vi.mocked(modelRepository.loadContext).mockResolvedValue({ assets: [], mappings: [] });
      const { result } = renderViewModel({ threeDAsset: shown });

      await waitFor(() => expect(result.current.finding?.status).toBe(FindAssetStatus.NOT_FOUND));
      act(() => result.current.openFindingAsset());

      expect(store.getState().navigationState.selectedAsset).toEqual(shown);
    });

    it('keeps waiting, with no overlay, while the assets cannot be read', async () => {
      vi.mocked(modelRepository.loadContext).mockRejectedValue(new Error('403 Forbidden'));

      const { result } = renderViewModel({ threeDAsset: shown });

      await waitFor(() => expect(result.current.assetsError).toBeDefined());
      expect(result.current.finding).toBeUndefined();
      expect(store.getState().navigationState.threeDAsset).toEqual(shown);
    });
  });
});

function buildAsset(
  assetKey: string,
  name: string,
  nodeId: number,
  treeIndex: number,
  subtreeSize: number,
  description?: string,
): TwinAsset {
  return {
    assetKey,
    name,
    description,
    metadata: [],
    nodeId,
    treeIndex,
    subtreeSize,
    mappedNodeCount: 1,
  };
}

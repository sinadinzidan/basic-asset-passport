import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import {
  makeThreeDWrapper,
  type ThreeDTestOptions,
} from '../../../../../__mocks__/ThreeDTestWrapper';
import type { AssetIdentifier } from '../../../../../types/asset';
import type { AssetDiagram } from '../../../../../types/assetDiagram';
import type { SceneAssetKeys } from '../../../three-d/view-models/useThreeDAssetListViewModel';
import { usePidCanvasViewModel } from '../usePidCanvasViewModel';

const SCENE_ASSETS: SceneAssetKeys = {
  assetKeys: ['asset-space:FLOC-1'],
  labels: [],
  isPending: false,
};
const PUMP = { space: 'asset-space', externalId: 'PUMP-1' };
const VALVE = { space: 'asset-space', externalId: 'VALVE-1' };
const DIAGRAMS: AssetDiagram[] = [
  {
    key: 'file-space:PID-100',
    file: { space: 'file-space', externalId: 'PID-100' },
    name: 'PID-100',
    pages: [1, 2],
  },
  {
    key: 'file-space:PID-200',
    file: { space: 'file-space', externalId: 'PID-200' },
    name: 'PID-200',
    pages: [],
  },
];

describe(usePidCanvasViewModel.name, () => {
  it('is loading while the P&IDs are looked up', () => {
    const { result } = renderViewModel({
      diagramRepository: { findAssetDiagrams: () => new Promise<never>(() => undefined) },
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.tiles).toEqual([]);
  });

  it('lays out one tile per P&ID page in P&ID order', async () => {
    const { result } = renderViewModel({
      diagramRepository: { findAssetDiagrams: () => Promise.resolve(DIAGRAMS) },
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.tiles.map(({ key }) => key)).toEqual([
      'file-space:PID-100#1',
      'file-space:PID-100#2',
      'file-space:PID-200#1',
    ]);
  });

  it('lists the P&IDs of the plant that matches the scene', async () => {
    const listAssets = vi.fn(() =>
      Promise.resolve({ items: [], nextCursor: null, hasMore: false }),
    );
    const { result } = renderViewModel({
      plantNames: ['Ruwais'],
      plantAssetService: { listAssets },
      diagramRepository: { findAssetDiagrams: () => Promise.resolve(DIAGRAMS) },
    });

    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.plantName).toBe('Ruwais');
    expect(listAssets).toHaveBeenCalledWith(undefined, 1000, 'Ruwais');
  });

  it('reports a failed lookup', async () => {
    const { result } = renderViewModel({
      diagramRepository: { findAssetDiagrams: () => Promise.reject(new Error('Forbidden')) },
    });

    await waitFor(() => expect(result.current.error?.message).toBe('Forbidden'));
    expect(result.current.isEmpty).toBe(false);
  });

  it('is empty when no P&ID shows a plant asset', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.isEmpty).toBe(true));
  });

  it('marks the selected asset', () => {
    const { result } = renderViewModel({}, PUMP);

    expect(result.current.isSelectedAsset(PUMP)).toBe(true);
    expect(result.current.isSelectedAsset(VALVE)).toBe(false);
  });

  it('selects a clicked asset and finds it in 3D', () => {
    const store = makeNavigationStore();
    const { result } = renderViewModel({ store });

    act(() => result.current.selectAsset(VALVE));

    expect(store.getState().navigationState.threeDAsset).toEqual(VALVE);
  });
});

function renderViewModel(
  options: ThreeDTestOptions = {},
  selectedAsset: AssetIdentifier | undefined = undefined,
) {
  return renderHook(
    () =>
      usePidCanvasViewModel({
        sceneName: 'Ruwais',
        sceneAssets: SCENE_ASSETS,
        selectedAsset,
      }),
    { wrapper: makeThreeDWrapper(options) },
  );
}

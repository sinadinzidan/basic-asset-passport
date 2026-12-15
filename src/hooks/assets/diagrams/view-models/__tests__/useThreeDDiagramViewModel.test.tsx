import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import { makeTwinSceneAsset } from '../../../../../__mocks__/threeD';
import {
  makeThreeDWrapper,
  type ThreeDTestOptions,
} from '../../../../../__mocks__/ThreeDTestWrapper';
import {
  DIAGRAM_LOOKING_UP_HINT,
  DIAGRAM_LOOKUP_FAILED_HINT,
  DIAGRAM_NONE_HINT,
} from '../../../../../constants/diagrams';
import type { AssetIdentifier } from '../../../../../types/asset';
import type { AssetDiagram, DiagramDrawing } from '../../../../../types/assetDiagram';
import { useThreeDDiagramViewModel } from '../useThreeDDiagramViewModel';

const SCENE_ASSET = makeTwinSceneAsset();
const SCENE_IDENTIFIER = { space: 'asset-instance-space', externalId: 'FLOC-100' };
const PASSPORT_ASSET = { space: 'reg', externalId: 'A-1' };
const OVERVIEW = makeDiagram('PID-1', 'P&ID 1', [3, 4]);
const DETAIL = makeDiagram('PID-2', 'P&ID 2', [1]);
const DRAWING: DiagramDrawing = {
  source: { type: 'instanceId', space: 'files', externalId: 'PID-1' },
  boxes: [],
};

describe(useThreeDDiagramViewModel.name, () => {
  it('is looking the P&IDs up first, and says so', () => {
    const { result } = renderViewModel({
      diagramRepository: { findAssetDiagrams: () => new Promise(() => undefined) },
    });

    expect(result.current.isLookingUp).toBe(true);
    expect(result.current.canShow).toBe(false);
    expect(result.current.hint).toBe(DIAGRAM_LOOKING_UP_HINT);
  });

  it('looks up the scene asset and the register asset when they differ', async () => {
    const findAssetDiagrams = vi.fn(() => Promise.resolve([OVERVIEW]));

    const { result } = renderViewModel(
      { diagramRepository: { findAssetDiagrams } },
      PASSPORT_ASSET,
    );

    await waitFor(() => expect(result.current.canShow).toBe(true));
    expect(findAssetDiagrams).toHaveBeenCalledWith([SCENE_IDENTIFIER, PASSPORT_ASSET]);
    expect(result.current.hint).toBeUndefined();
  });

  it('looks up the scene asset once when it is the register asset', async () => {
    const findAssetDiagrams = vi.fn(() => Promise.resolve([]));

    renderViewModel({ diagramRepository: { findAssetDiagrams } }, SCENE_IDENTIFIER);

    await waitFor(() => expect(findAssetDiagrams).toHaveBeenCalledWith([SCENE_IDENTIFIER]));
  });

  it('cannot show a P&ID when none shows the asset', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.isLookingUp).toBe(false));
    expect(result.current.canShow).toBe(false);
    expect(result.current.hint).toBe(DIAGRAM_NONE_HINT);
  });

  it('says when the lookup failed', async () => {
    const { result } = renderViewModel({
      diagramRepository: { findAssetDiagrams: () => Promise.reject(new Error('Forbidden')) },
    });

    await waitFor(() => expect(result.current.hint).toBe(DIAGRAM_LOOKUP_FAILED_HINT));
    expect(result.current.canShow).toBe(false);
  });

  it('opens the first P&ID on the first page the asset is on, and loads it', async () => {
    // Arrange
    const store = makeNavigationStore();
    const loadDiagram = vi.fn(() => Promise.resolve(DRAWING));
    const { result } = renderViewModel({
      store,
      diagramRepository: {
        findAssetDiagrams: () => Promise.resolve([OVERVIEW, DETAIL]),
        loadDiagram,
      },
    });

    await waitFor(() => expect(result.current.canShow).toBe(true));

    // Act
    act(() => result.current.open());

    // Assert
    expect(store.getState().navigationState.twinDiagram).toEqual({ ...OVERVIEW.file, page: 3 });
    expect(result.current.isOpen).toBe(true);
    expect(result.current.title).toBe('P&ID 1');
    expect(result.current.activeKey).toBe(OVERVIEW.key);
    await waitFor(() => expect(result.current.drawing).toEqual(DRAWING));
    expect(loadDiagram).toHaveBeenCalledWith({ ...OVERVIEW.file, page: 3 });
  });

  it('switches to another P&ID on its first page', async () => {
    const store = makeNavigationStore();
    const { result } = renderViewModel({
      store,
      diagramRepository: { findAssetDiagrams: () => Promise.resolve([OVERVIEW, DETAIL]) },
    });

    await waitFor(() => expect(result.current.canShow).toBe(true));
    act(() => result.current.open());

    act(() => result.current.changeDiagram(DETAIL.key));

    expect(store.getState().navigationState.twinDiagram).toEqual({ ...DETAIL.file, page: 1 });
  });

  it('turns the page and closes the P&ID', async () => {
    const store = makeNavigationStore();
    const { result } = renderViewModel({
      store,
      diagramRepository: { findAssetDiagrams: () => Promise.resolve([OVERVIEW]) },
    });

    await waitFor(() => expect(result.current.canShow).toBe(true));
    act(() => result.current.open());

    act(() => result.current.changePage(4));
    expect(result.current.page).toBe(4);

    act(() => result.current.close());
    expect(store.getState().navigationState).not.toHaveProperty('twinDiagram');
    expect(result.current.isOpen).toBe(false);
  });

  it('reports a drawing that could not be loaded', async () => {
    const store = makeNavigationStore();
    const { result } = renderViewModel({
      store,
      diagramRepository: {
        findAssetDiagrams: () => Promise.resolve([OVERVIEW]),
        loadDiagram: () => Promise.reject(new Error('Not found')),
      },
    });

    await waitFor(() => expect(result.current.canShow).toBe(true));

    act(() => result.current.open());

    await waitFor(() => expect(result.current.drawingError?.message).toBe('Not found'));
  });

  it('opens an asset found on the P&ID in the register and closes the P&ID', async () => {
    const store = makeNavigationStore();
    const { result } = renderViewModel({
      store,
      diagramRepository: { findAssetDiagrams: () => Promise.resolve([OVERVIEW]) },
    });

    await waitFor(() => expect(result.current.canShow).toBe(true));
    act(() => result.current.open());

    act(() => result.current.openAsset(PASSPORT_ASSET));

    expect(store.getState().navigationState.selectedAsset).toEqual(PASSPORT_ASSET);
    expect(store.getState().navigationState).not.toHaveProperty('twinDiagram');
  });

  it('tells the boxes of the picked asset from the others', () => {
    const { result } = renderViewModel({}, PASSPORT_ASSET);

    expect(result.current.isSelectedAsset(SCENE_IDENTIFIER)).toBe(true);
    expect(result.current.isSelectedAsset(PASSPORT_ASSET)).toBe(true);
    expect(result.current.isSelectedAsset({ space: 'reg', externalId: 'A-2' })).toBe(false);
  });
});

function renderViewModel(options: ThreeDTestOptions = {}, passportAsset?: AssetIdentifier) {
  return renderHook(() => useThreeDDiagramViewModel(SCENE_ASSET, passportAsset), {
    wrapper: makeThreeDWrapper(options),
  });
}

function makeDiagram(externalId: string, name: string, pages: number[]): AssetDiagram {
  return { key: `files:${externalId}`, file: { space: 'files', externalId }, name, pages };
}

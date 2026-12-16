import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import {
  makeThreeDWrapper,
  type ThreeDTestOptions,
} from '../../../../../__mocks__/ThreeDTestWrapper';
import type { AssetIdentifier } from '../../../../../types/asset';
import type { DiagramPages } from '../../../../../types/assetDiagram';
import type { TwinCanvasDiagram } from '../../../../../types/navigation';
import { usePidCanvasViewModel } from '../usePidCanvasViewModel';

const PUMP = { space: 'asset-space', externalId: 'PUMP-1' };
const VALVE = { space: 'asset-space', externalId: 'VALVE-1' };
const PID_10: TwinCanvasDiagram = { space: 'file-space', externalId: 'PID-A', pages: [1, 2] };
const PID_2: TwinCanvasDiagram = { space: 'file-space', externalId: 'PID-B', pages: [4] };
const NAMES: Record<string, string> = { 'PID-A': 'P&ID 10', 'PID-B': 'P&ID 2' };

describe(usePidCanvasViewModel.name, () => {
  it('is empty until P&IDs are added', () => {
    const { result } = renderViewModel();

    expect(result.current.isEmpty).toBe(true);
    expect(result.current.tiles).toEqual([]);
  });

  it('lays out one tile per page of the added P&IDs, ordered by P&ID name', async () => {
    const { result } = renderViewModel({ store: canvasStore() });

    await waitFor(() => expect(result.current.tiles[0]?.name).toBe('P&ID 2'));
    expect(result.current.tiles.map(({ key, name, page }) => ({ key, name, page }))).toEqual([
      { key: 'file-space:PID-B#4', name: 'P&ID 2', page: 4 },
      { key: 'file-space:PID-A#1', name: 'P&ID 10', page: 1 },
      { key: 'file-space:PID-A#2', name: 'P&ID 10', page: 2 },
    ]);
    expect(result.current.isEmpty).toBe(false);
  });

  it('shows the tiles by external ID while the names load', () => {
    const { result } = renderViewModel({
      store: canvasStore(),
      diagramRepository: { nameDiagrams: () => new Promise<never>(() => undefined) },
    });

    expect(result.current.tiles.map(({ name }) => name)).toEqual(['PID-A', 'PID-A', 'PID-B']);
  });

  it('removes a P&ID from the canvas', () => {
    const store = canvasStore();
    const { result } = renderViewModel({ store });

    act(() => result.current.removeDiagram(PID_10));

    expect(store.getState().navigationState.twinCanvasDiagrams).toEqual([PID_2]);
  });

  it('clears the canvas', () => {
    const store = canvasStore();
    const { result } = renderViewModel({ store });

    act(() => result.current.clear());

    expect(store.getState().navigationState).not.toHaveProperty('twinCanvasDiagrams');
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

function canvasStore() {
  return makeNavigationStore({ twinCanvasDiagrams: [PID_10, PID_2] });
}

function renderViewModel(options: ThreeDTestOptions = {}, selectedAsset?: AssetIdentifier) {
  const nameDiagrams = vi.fn((found: DiagramPages[]) =>
    Promise.resolve(
      found.map(({ file, pages }) => ({
        key: `${file.space}:${file.externalId}`,
        file,
        name: NAMES[file.externalId] ?? file.externalId,
        pages,
      })),
    ),
  );

  return renderHook(() => usePidCanvasViewModel({ selectedAsset }), {
    wrapper: makeThreeDWrapper({
      ...options,
      diagramRepository: { nameDiagrams, ...options.diagramRepository },
    }),
  });
}

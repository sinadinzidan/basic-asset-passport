import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { makeThreeDWrapper } from '../../../../../__mocks__/ThreeDTestWrapper';
import type { DiagramDrawing } from '../../../../../types/assetDiagram';
import { usePidTileViewModel } from '../usePidTileViewModel';

const FILE = { space: 'file-space', externalId: 'PID-100' };
const DRAWING: DiagramDrawing = { source: { type: 'instanceId', ...FILE }, boxes: [] };

describe(usePidTileViewModel.name, () => {
  it('is loading while the drawing loads', () => {
    const { result } = renderHook(() => usePidTileViewModel(FILE), {
      wrapper: makeThreeDWrapper(),
    });

    expect(result.current.isLoading).toBe(true);
    expect(result.current.drawing).toBeUndefined();
  });

  it('returns the loaded drawing', async () => {
    const { result } = renderHook(() => usePidTileViewModel(FILE), {
      wrapper: makeThreeDWrapper({
        diagramRepository: { loadDiagram: () => Promise.resolve(DRAWING) },
      }),
    });

    await waitFor(() => expect(result.current.drawing).toEqual(DRAWING));
    expect(result.current.error).toBeNull();
  });

  it('reports a drawing that failed to load', async () => {
    const { result } = renderHook(() => usePidTileViewModel(FILE), {
      wrapper: makeThreeDWrapper({
        diagramRepository: { loadDiagram: () => Promise.reject(new Error('Gone')) },
      }),
    });

    await waitFor(() => expect(result.current.error?.message).toBe('Gone'));
  });
});

import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeNavigationStore } from '../../../../../__mocks__/navigation';
import {
  makeThreeDWrapper,
  type ThreeDTestOptions,
} from '../../../../../__mocks__/ThreeDTestWrapper';
import { TwinCanvas } from '../../../../../enums/twinCanvas';
import type { AssetDiagram } from '../../../../../types/assetDiagram';
import { NoticeToastContext, type NoticeToast } from '../../../../general/useNoticeToast';
import { SuccessToastContext } from '../../../../general/useSuccessToast';
import { useAddAssetDiagramsViewModel } from '../useAddAssetDiagramsViewModel';

const PUMP = { space: 'asset-space', externalId: 'PUMP-1' };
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
    pages: [3],
  },
];

describe(useAddAssetDiagramsViewModel.name, () => {
  let showSuccess: (message: string) => void;
  let notices: NoticeToast;

  beforeEach(() => {
    showSuccess = vi.fn();
    notices = { showInfo: vi.fn(), showError: vi.fn() };
  });

  it('adds every P&ID of the asset to the canvas and says how many', async () => {
    const store = makeNavigationStore({ twinCanvas: TwinCanvas.PID });
    const findAssetDiagrams = vi.fn(() => Promise.resolve(DIAGRAMS));
    const { result } = renderViewModel({ store, diagramRepository: { findAssetDiagrams } });

    await act(() => result.current.add());

    expect(findAssetDiagrams).toHaveBeenCalledWith([PUMP]);
    expect(store.getState().navigationState.twinCanvasDiagrams).toEqual([
      { space: 'file-space', externalId: 'PID-100', pages: [1, 2] },
      { space: 'file-space', externalId: 'PID-200', pages: [3] },
    ]);
    expect(showSuccess).toHaveBeenCalledWith('Added 2 P&IDs of Pump 1 to the canvas.');
  });

  it('says when the asset is on no P&ID', async () => {
    const store = makeNavigationStore({ twinCanvas: TwinCanvas.PID });
    const { result } = renderViewModel({ store });

    await act(() => result.current.add());

    expect(notices.showInfo).toHaveBeenCalledWith('Pump 1 is not on any P&ID.');
    expect(store.getState().navigationState).not.toHaveProperty('twinCanvasDiagrams');
  });

  it('says when the P&IDs could not be looked up', async () => {
    const { result } = renderViewModel({
      diagramRepository: { findAssetDiagrams: () => Promise.reject(new Error('Forbidden')) },
    });

    await act(() => result.current.add());

    expect(notices.showError).toHaveBeenCalledWith(
      'The P&IDs of Pump 1 could not be looked up. Forbidden',
    );
  });

  it('is busy while it looks up the P&IDs', async () => {
    const { result } = renderViewModel({
      diagramRepository: { findAssetDiagrams: () => new Promise<never>(() => undefined) },
    });

    act(() => void result.current.add());

    await waitFor(() => expect(result.current.isAdding).toBe(true));
  });

  function renderViewModel(options: ThreeDTestOptions) {
    const Wrapper = makeThreeDWrapper(options);

    function Providers({ children }: { children: ReactNode }) {
      return (
        <Wrapper>
          <SuccessToastContext.Provider value={showSuccess}>
            <NoticeToastContext.Provider value={notices}>{children}</NoticeToastContext.Provider>
          </SuccessToastContext.Provider>
        </Wrapper>
      );
    }

    return renderHook(() => useAddAssetDiagramsViewModel(PUMP, 'Pump 1'), { wrapper: Providers });
  }
});

import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import type { AssetCaseService } from '../../../../services/assets/cases/assetCase';
import { SuccessToastContext } from '../../../general/useSuccessToast';
import { AssetClientContext } from '../../useAssetClient';
import { UseAddAssetCaseContext } from '../useAddAssetCase';
import { useSaveAssetCase } from '../useSaveAssetCase';

const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };
const newCase = {
  title: 'Pressure spike',
  description: '',
  assignee: 'Kim Lee',
  timeseries: [{ space: 'ts-space', externalId: 'PI.1' }],
  rangeStart: 1_000,
  rangeEnd: 2_000,
};

describe(useSaveAssetCase.name, () => {
  let caseService: Pick<AssetCaseService, 'createAssetCase'>;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    caseService = { createAssetCase: vi.fn(() => Promise.resolve()) };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UseAddAssetCaseContext.Provider value={{ createAssetCaseService: () => caseService }}>
        <QueryWrapper>
          <SuccessToastContext.Provider value={vi.fn()}>
            <AssetClientContext.Provider value={makeMockClient()}>
              {children}
            </AssetClientContext.Provider>
          </SuccessToastContext.Provider>
        </QueryWrapper>
      </UseAddAssetCaseContext.Provider>
    );
  });

  it('allows saving a valid case only', () => {
    const { result } = renderHook(() => useSaveAssetCase(assetIdentifier), { wrapper });

    expect(result.current.canSave(newCase)).toBe(true);
    expect(result.current.canSave({ ...newCase, title: ' ' })).toBe(false);
  });

  it('saves the case for the asset and reports it saved', async () => {
    const onSaved = vi.fn();
    const { result } = renderHook(() => useSaveAssetCase(assetIdentifier), { wrapper });

    act(() => result.current.save(newCase, onSaved));

    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(caseService.createAssetCase).toHaveBeenCalledWith(assetIdentifier, newCase);
  });

  it('does not save an invalid case', () => {
    const { result } = renderHook(() => useSaveAssetCase(assetIdentifier), { wrapper });

    act(() => result.current.save({ ...newCase, title: '' }, vi.fn()));

    expect(caseService.createAssetCase).not.toHaveBeenCalled();
  });

  it('reports a failed save even when the error has no message', async () => {
    vi.mocked(caseService.createAssetCase).mockRejectedValue(new Error(''));
    const { result } = renderHook(() => useSaveAssetCase(assetIdentifier), { wrapper });

    expect(result.current.hasSaveFailed).toBe(false);

    act(() => result.current.save(newCase, vi.fn()));

    await waitFor(() => expect(result.current.hasSaveFailed).toBe(true));
  });

  it('gives the reason a save failed, and discards it', async () => {
    vi.mocked(caseService.createAssetCase).mockRejectedValue(new Error('Forbidden'));
    const onSaved = vi.fn();
    const { result } = renderHook(() => useSaveAssetCase(assetIdentifier), { wrapper });

    expect(result.current.saveErrorReason).toBeNull();

    act(() => result.current.save(newCase, onSaved));

    await waitFor(() => expect(result.current.saveErrorReason).toBe('Forbidden'));
    expect(onSaved).not.toHaveBeenCalled();

    act(() => result.current.discardSaveError());

    await waitFor(() => expect(result.current.saveErrorReason).toBeNull());
  });

  it('is saving while the case is written', async () => {
    vi.mocked(caseService.createAssetCase).mockReturnValue(new Promise(() => undefined));
    const { result } = renderHook(() => useSaveAssetCase(assetIdentifier), { wrapper });

    act(() => result.current.save(newCase, vi.fn()));

    await waitFor(() => expect(result.current.isSaving).toBe(true));
    expect(result.current.canSave(newCase)).toBe(false);
  });
});

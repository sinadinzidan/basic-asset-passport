import type { QueryClient } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import {
  makeQueryClientWrapper,
  makeTestQueryClient,
} from '../../../../__mocks__/QueryClientWrapper';
import { CASE_CREATED_MESSAGE } from '../../../../constants/cases';
import type { AssetCaseService } from '../../../../services/assets/cases/assetCase';
import { SuccessToastContext, type ShowSuccessToast } from '../../../general/useSuccessToast';
import { AssetClientContext } from '../../useAssetClient';
import { useAddAssetCase, UseAddAssetCaseContext } from '../useAddAssetCase';
import { getAssetCasesQueryKey } from '../useAssetCases';

const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };
const newCase = {
  title: 'Pressure spike',
  description: '',
  assignee: 'Kim Lee',
  timeseries: [{ space: 'ts-space', externalId: 'PI.1' }],
  rangeStart: 1_000,
  rangeEnd: 2_000,
};

describe(useAddAssetCase.name, () => {
  const client = makeMockClient();
  let queryClient: QueryClient;
  let mockContext: Pick<AssetCaseService, 'createAssetCase'>;
  let showSuccessToast: ShowSuccessToast;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    queryClient = makeTestQueryClient();
    mockContext = {
      createAssetCase: vi.fn(() => Promise.resolve()),
    };
    showSuccessToast = vi.fn();
    const QueryWrapper = makeQueryClientWrapper(queryClient);

    wrapper = ({ children }) => (
      <UseAddAssetCaseContext.Provider value={{ createAssetCaseService: () => mockContext }}>
        <QueryWrapper>
          <SuccessToastContext.Provider value={showSuccessToast}>
            <AssetClientContext.Provider value={client}>{children}</AssetClientContext.Provider>
          </SuccessToastContext.Provider>
        </QueryWrapper>
      </UseAddAssetCaseContext.Provider>
    );
  });

  it('creates the case for the asset with the injected client', async () => {
    const { result } = renderHook(() => useAddAssetCase(assetIdentifier), {
      wrapper,
    });

    await act(async () => {
      await result.current.addCase(newCase);
    });

    expect(mockContext.createAssetCase).toHaveBeenCalledWith(assetIdentifier, newCase);
  });

  it('refreshes the cases of that asset after a save', async () => {
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useAddAssetCase(assetIdentifier), {
      wrapper,
    });

    await act(async () => {
      await result.current.addCase(newCase);
    });

    expect(invalidate).toHaveBeenCalledWith({
      queryKey: getAssetCasesQueryKey(client.project, assetIdentifier),
    });
  });

  it('reports a failed save and does not refresh the cases', async () => {
    vi.mocked(mockContext.createAssetCase).mockRejectedValue(new Error('Forbidden'));
    const invalidate = vi.spyOn(queryClient, 'invalidateQueries');
    const { result } = renderHook(() => useAddAssetCase(assetIdentifier), {
      wrapper,
    });

    await act(async () => {
      await result.current.addCase(newCase).catch(() => undefined);
    });

    await waitFor(() => expect(result.current.error).not.toBeNull());
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('confirms that the case was added', async () => {
    const { result } = renderHook(() => useAddAssetCase(assetIdentifier), { wrapper });

    await act(async () => {
      await result.current.addCase(newCase);
    });

    expect(showSuccessToast).toHaveBeenCalledWith(CASE_CREATED_MESSAGE);
  });

  it('confirms nothing when the save fails', async () => {
    vi.mocked(mockContext.createAssetCase).mockRejectedValue(new Error('Forbidden'));
    const { result } = renderHook(() => useAddAssetCase(assetIdentifier), { wrapper });

    await act(async () => {
      await result.current.addCase(newCase).catch(() => undefined);
    });

    expect(showSuccessToast).not.toHaveBeenCalled();
  });
});

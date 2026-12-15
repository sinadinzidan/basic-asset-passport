import { renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAssetCase } from '../../../../__mocks__/cases';
import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeLimitedList } from '../../../../__mocks__/lists';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import { CASE_QUERY_LIMIT } from '../../../../constants/cases';
import type { AssetCaseService } from '../../../../services/assets/cases/assetCase';
import type { AssetCase } from '../../../../types/case';
import type { LimitedList } from '../../../../types/list';
import { AssetClientContext } from '../../useAssetClient';
import { useAssetCases, UseAssetCasesContext } from '../useAssetCases';

const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };

describe(useAssetCases.name, () => {
  const client = makeMockClient();
  let mockContext: Pick<AssetCaseService, 'listAssetCases'>;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    mockContext = {
      listAssetCases: vi.fn(() => Promise.resolve(makeLimitedList([makeAssetCase()]))),
    };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UseAssetCasesContext.Provider value={{ createAssetCaseService: () => mockContext }}>
        <QueryWrapper>
          <AssetClientContext.Provider value={client}>{children}</AssetClientContext.Provider>
        </QueryWrapper>
      </UseAssetCasesContext.Provider>
    );
  });

  it('is pending until the cases arrive', async () => {
    const { result } = renderHook(() => useAssetCases(assetIdentifier), {
      wrapper,
    });

    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.isPending).toBe(false));
  });

  it('loads the cases of the asset with the injected client', async () => {
    const cases = makeLimitedList([makeAssetCase({ externalId: 'case-2' })]);

    vi.mocked(mockContext.listAssetCases).mockResolvedValue(cases);

    const { result } = renderHook(() => useAssetCases(assetIdentifier), {
      wrapper,
    });

    await waitFor(() => expect(result.current.data).toEqual(cases));
    expect(mockContext.listAssetCases).toHaveBeenCalledWith(assetIdentifier, CASE_QUERY_LIMIT);
  });

  it('reads on to a longer limit while the cases already read stay', async () => {
    // Arrange
    const firstPage = makeLimitedList([makeAssetCase({ externalId: 'case-1' })], true);
    const longer = deferred<LimitedList<AssetCase>>();

    vi.mocked(mockContext.listAssetCases)
      .mockResolvedValueOnce(firstPage)
      .mockReturnValueOnce(longer.promise);
    const { result, rerender } = renderHook(({ limit }) => useAssetCases(assetIdentifier, limit), {
      wrapper,
      initialProps: { limit: 1 },
    });

    await waitFor(() => expect(result.current.data).toEqual(firstPage));

    // Act
    rerender({ limit: 2 });

    // Assert
    expect(result.current.data).toEqual(firstPage);
    expect(result.current.isLoadingMore).toBe(true);
    expect(mockContext.listAssetCases).toHaveBeenLastCalledWith(assetIdentifier, 2);
    longer.resolve(makeLimitedList([makeAssetCase()]));
    await waitFor(() => expect(result.current.isLoadingMore).toBe(false));
  });

  it('never shows the cases of another asset while its own load', async () => {
    // Arrange
    const otherAsset = { space: 'asset-space', externalId: 'FLOC-2' };

    vi.mocked(mockContext.listAssetCases)
      .mockResolvedValueOnce(makeLimitedList([makeAssetCase()]))
      .mockReturnValueOnce(deferred<LimitedList<AssetCase>>().promise);
    const { result, rerender } = renderHook(({ asset }) => useAssetCases(asset), {
      wrapper,
      initialProps: { asset: assetIdentifier },
    });

    await waitFor(() => expect(result.current.isPending).toBe(false));

    // Act
    rerender({ asset: otherAsset });

    // Assert
    expect(result.current.data).toBeUndefined();
    expect(result.current.isPending).toBe(true);
  });

  it('reports a failed load as an error', async () => {
    vi.mocked(mockContext.listAssetCases).mockRejectedValue(new Error('failed'));

    const { result } = renderHook(() => useAssetCases(assetIdentifier), {
      wrapper,
    });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });

  it('caches the cases of each asset separately', async () => {
    const { result, rerender } = renderHook(
      ({ externalId }: { externalId: string }) =>
        useAssetCases({ space: 'asset-space', externalId }),
      { wrapper, initialProps: { externalId: 'FLOC-1' } },
    );

    await waitFor(() => expect(result.current.isPending).toBe(false));

    rerender({ externalId: 'FLOC-2' });

    await waitFor(() => expect(mockContext.listAssetCases).toHaveBeenCalledTimes(2));
  });
});

function deferred<Value>() {
  let resolve: (value: Value) => void = () => {};
  const promise = new Promise<Value>((resolvePromise) => {
    resolve = resolvePromise;
  });

  return { promise, resolve };
}

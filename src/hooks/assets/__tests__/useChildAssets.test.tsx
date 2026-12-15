import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAssetListItem, makeAssetPage } from '../../../__mocks__/assets';
import { makeMockClient } from '../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../__mocks__/QueryClientWrapper';
import { AssetClientContext } from '../useAssetClient';
import { UseChildAssetsContext, useChildAssets, type ChildAssetService } from '../useChildAssets';

const PAGE_SIZE = 50;
const PARENT = { space: 'instances', externalId: 'FLOC-1' };
const FIRST = makeAssetListItem({ externalId: 'FLOC-2' });
const SECOND = makeAssetListItem({ externalId: 'FLOC-3' });

describe(useChildAssets.name, () => {
  let service: ChildAssetService;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    service = { listChildAssets: vi.fn(() => Promise.resolve(makeAssetPage([FIRST]))) };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UseChildAssetsContext.Provider value={{ createAssetService: () => service }}>
        <QueryWrapper>
          <AssetClientContext.Provider value={makeMockClient()}>
            {children}
          </AssetClientContext.Provider>
        </QueryWrapper>
      </UseChildAssetsContext.Provider>
    );
  });

  it('reads the first page of children of the parent', async () => {
    const { result } = renderHook(() => useChildAssets(PARENT, PAGE_SIZE), { wrapper });

    await waitFor(() => expect(result.current.items).toEqual([FIRST]));

    expect(service.listChildAssets).toHaveBeenCalledWith(PARENT, undefined, PAGE_SIZE);
    expect(result.current.isPending).toBe(false);
  });

  it('adds the next page, read from its cursor, on see more', async () => {
    // Arrange
    vi.mocked(service.listChildAssets)
      .mockResolvedValueOnce(makeAssetPage([FIRST], 'cursor-2'))
      .mockResolvedValueOnce(makeAssetPage([SECOND]));
    const { result } = renderHook(() => useChildAssets(PARENT, PAGE_SIZE), { wrapper });

    await waitFor(() => expect(result.current.canSeeMore).toBe(true));

    // Act
    act(() => result.current.seeMore());

    // Assert
    await waitFor(() => expect(result.current.items).toEqual([FIRST, SECOND]));
    expect(service.listChildAssets).toHaveBeenLastCalledWith(PARENT, 'cursor-2', PAGE_SIZE);
    expect(result.current.canSeeMore).toBe(false);
  });

  it('reports a failed read and retries it', async () => {
    vi.mocked(service.listChildAssets)
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue(makeAssetPage([FIRST]));
    const { result } = renderHook(() => useChildAssets(PARENT, PAGE_SIZE), { wrapper });

    await waitFor(() => expect(result.current.error?.message).toBe('boom'));
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.items).toEqual([FIRST]));
  });
});

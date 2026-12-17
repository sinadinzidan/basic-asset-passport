import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAssetListItem, makeAssetPage } from '../../../../../__mocks__/assets';
import { makeMockClient } from '../../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../../__mocks__/QueryClientWrapper';
import { ASSET_LIST_PAGE_SIZE } from '../../../../../constants/threeD';
import { AssetClientContext } from '../../../useAssetClient';
import { UseChildAssetsContext, type ChildAssetService } from '../../../useChildAssets';
import { useThreeDAssetChildrenViewModel } from '../useThreeDAssetChildrenViewModel';

const PARENT = makeAssetListItem({ externalId: 'FLOC-1', name: 'Pump station' });
const PUMP = makeAssetListItem({ externalId: 'FLOC-2', name: 'Pump' });
const VALVE = makeAssetListItem({ externalId: 'FLOC-3', name: 'Valve' });

describe(useThreeDAssetChildrenViewModel.name, () => {
  let service: ChildAssetService;

  beforeEach(() => {
    service = { listChildAssets: vi.fn(() => Promise.resolve(makeAssetPage([PUMP], 'cursor-2'))) };
  });

  it('is loading the children first', () => {
    vi.mocked(service.listChildAssets).mockReturnValue(new Promise(() => undefined));

    const { result } = renderViewModel();

    expect(result.current.isPending).toBe(true);
    expect(result.current.children).toEqual([]);
  });

  it('lists the first page of children by cursor', async () => {
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.children).toEqual([PUMP]));
    expect(service.listChildAssets).toHaveBeenCalledWith(
      { space: PARENT.space, externalId: PARENT.externalId },
      undefined,
      ASSET_LIST_PAGE_SIZE,
    );
    expect(result.current.canSeeMore).toBe(true);
    expect(result.current.isChildListEmpty).toBe(false);
  });

  it('adds the next page of children on see more', async () => {
    vi.mocked(service.listChildAssets)
      .mockResolvedValueOnce(makeAssetPage([PUMP], 'cursor-2'))
      .mockResolvedValueOnce(makeAssetPage([VALVE]));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.canSeeMore).toBe(true));
    act(() => result.current.seeMore());

    await waitFor(() => expect(result.current.children).toEqual([PUMP, VALVE]));
  });

  it('says when the asset has no children', async () => {
    vi.mocked(service.listChildAssets).mockResolvedValue(makeAssetPage([]));

    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.isChildListEmpty).toBe(true));
  });

  it('reports a failed read and retries it', async () => {
    vi.mocked(service.listChildAssets)
      .mockRejectedValueOnce(new Error('408 Request Timeout'))
      .mockResolvedValue(makeAssetPage([PUMP]));
    const { result } = renderViewModel();

    await waitFor(() => expect(result.current.error?.message).toBe('408 Request Timeout'));
    expect(result.current.isChildListEmpty).toBe(false);
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.children).toEqual([PUMP]));
  });

  function renderViewModel() {
    const QueryWrapper = makeQueryClientWrapper();
    const wrapper: ComponentType<{ children: ReactNode }> = ({ children }) => (
      <QueryWrapper>
        <AssetClientContext.Provider value={makeMockClient()}>
          <UseChildAssetsContext.Provider value={{ createAssetService: () => service }}>
            {children}
          </UseChildAssetsContext.Provider>
        </AssetClientContext.Provider>
      </QueryWrapper>
    );

    return renderHook(() => useThreeDAssetChildrenViewModel(PARENT), { wrapper });
  }
});

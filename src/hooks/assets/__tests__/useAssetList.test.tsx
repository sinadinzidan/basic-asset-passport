import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAssetListItem } from '../../../__mocks__/assets';
import { makeMockClient } from '../../../__mocks__/cogniteClient';
import { makeLimitedList } from '../../../__mocks__/lists';
import { makeQueryClientWrapper } from '../../../__mocks__/QueryClientWrapper';
import type { AssetService } from '../../../services/assets/asset';
import type { AssetListItem } from '../../../types/asset';
import type { LimitedList } from '../../../types/list';
import { AssetClientContext } from '../useAssetClient';
import { useAssetList, UseAssetListContext } from '../useAssetList';

describe(useAssetList.name, () => {
  let listAssetsByName: AssetService['listAssetsByName'];
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    listAssetsByName = vi.fn(() => Promise.resolve(makeLimitedList([makeAssetListItem()])));
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UseAssetListContext.Provider value={{ createAssetService: () => ({ listAssetsByName }) }}>
        <QueryWrapper>
          <AssetClientContext.Provider value={makeMockClient()}>
            {children}
          </AssetClientContext.Provider>
        </QueryWrapper>
      </UseAssetListContext.Provider>
    );
  });

  it('reads the assets with the limit and the trimmed search', async () => {
    const { result } = renderHook(() => useAssetList(' pump ', 20), { wrapper });

    await waitFor(() => expect(result.current.data?.items).toHaveLength(1));

    expect(listAssetsByName).toHaveBeenCalledWith(20, 'pump');
  });

  it('keeps the rows on screen while a longer list loads', async () => {
    let resolveLonger: (value: LimitedList<AssetListItem>) => void = () => undefined;
    const { result, rerender } = renderHook(({ limit }) => useAssetList('', limit), {
      wrapper,
      initialProps: { limit: 20 },
    });

    await waitFor(() => expect(result.current.data?.items).toHaveLength(1));
    vi.mocked(listAssetsByName).mockReturnValue(
      new Promise((resolve) => {
        resolveLonger = resolve;
      }),
    );
    rerender({ limit: 40 });

    expect(result.current.isLoadingMore).toBe(true);
    expect(result.current.data?.items).toHaveLength(1);
    await act(async () => resolveLonger(makeLimitedList([])));
  });

  it('does not show the rows of another search while it loads', async () => {
    const { result, rerender } = renderHook(({ search }) => useAssetList(search, 20), {
      wrapper,
      initialProps: { search: '' },
    });

    await waitFor(() => expect(result.current.data?.items).toHaveLength(1));
    vi.mocked(listAssetsByName).mockReturnValue(new Promise(() => undefined));
    rerender({ search: 'valve' });

    expect(result.current.data).toBeUndefined();
  });

  it('reports a failed read', async () => {
    vi.mocked(listAssetsByName).mockRejectedValue(new Error('boom'));

    const { result } = renderHook(() => useAssetList('', 20), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
  });
});

import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { makeAssetListItem } from '../../../../../__mocks__/assets';
import { ASSET_LIST_PAGE_SIZE } from '../../../../../constants/threeD';
import { useThreeDLocalChildrenViewModel } from '../useThreeDLocalChildrenViewModel';

const CHILDREN = Array.from({ length: ASSET_LIST_PAGE_SIZE + 1 }, (_value, index) =>
  makeAssetListItem({ externalId: `FLOC-${index}` }),
);

describe(useThreeDLocalChildrenViewModel.name, () => {
  it('shows the first page of the children it was given', () => {
    const { result } = renderHook(() => useThreeDLocalChildrenViewModel(CHILDREN));

    expect(result.current.children).toHaveLength(ASSET_LIST_PAGE_SIZE);
    expect(result.current.canSeeMore).toBe(true);
    expect(result.current.isPending).toBe(false);
    expect(result.current.error).toBeUndefined();
  });

  it('shows the rest on see more', () => {
    const { result } = renderHook(() => useThreeDLocalChildrenViewModel(CHILDREN));

    act(() => result.current.seeMore());

    expect(result.current.children).toHaveLength(ASSET_LIST_PAGE_SIZE + 1);
    expect(result.current.canSeeMore).toBe(false);
  });

  it('says there are no children when it was given none', () => {
    const { result } = renderHook(() => useThreeDLocalChildrenViewModel([]));

    expect(result.current.isChildListEmpty).toBe(true);
  });
});

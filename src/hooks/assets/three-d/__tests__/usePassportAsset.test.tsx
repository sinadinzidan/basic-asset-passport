import { renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import { makeTwinSceneAsset } from '../../../../__mocks__/threeD';
import type { PassportAssetLookupService } from '../../../../services/assets/three-d/passportAssetLookup';
import { AssetClientContext } from '../../useAssetClient';
import { usePassportAsset, UsePassportAssetContext } from '../usePassportAsset';

describe(usePassportAsset.name, () => {
  it('looks the scene asset up in the register by its reference', async () => {
    const findPassportAsset = vi.fn(() => Promise.resolve({ space: 'reg', externalId: 'A-1' }));
    const { result } = renderHook(
      () =>
        usePassportAsset(
          makeTwinSceneAsset({
            assetKey: 'cdm:P-101',
            name: 'Feed pump',
            metadata: [{ key: 'Tags', value: 'P-101' }],
          }),
        ),
      { wrapper: makeWrapper({ findPassportAsset }) },
    );

    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(findPassportAsset).toHaveBeenCalledWith({
      space: 'cdm',
      externalId: 'P-101',
      name: 'Feed pump',
      tags: ['P-101'],
    });
    expect(result.current.data).toEqual({ space: 'reg', externalId: 'A-1' });
  });

  it('has no asset when the register does not hold it', async () => {
    const { result } = renderHook(() => usePassportAsset(makeTwinSceneAsset()), {
      wrapper: makeWrapper({ findPassportAsset: () => Promise.resolve(null) }),
    });

    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(result.current.data).toBeUndefined();
    expect(result.current.isError).toBe(false);
  });

  it('reports a failed lookup', async () => {
    const { result } = renderHook(() => usePassportAsset(makeTwinSceneAsset()), {
      wrapper: makeWrapper({ findPassportAsset: () => Promise.reject(new Error('403 Forbidden')) }),
    });

    await waitFor(() => expect(result.current.isError).toBe(true));

    expect(result.current.error?.message).toBe('403 Forbidden');
  });
});

function makeWrapper(service: PassportAssetLookupService): ComponentType<{ children: ReactNode }> {
  const QueryWrapper = makeQueryClientWrapper();
  const deps = { createPassportAssetLookupService: () => service };

  return function Wrapper({ children }) {
    return (
      <QueryWrapper>
        <AssetClientContext.Provider value={makeMockClient()}>
          <UsePassportAssetContext.Provider value={deps}>
            {children}
          </UsePassportAssetContext.Provider>
        </AssetClientContext.Provider>
      </QueryWrapper>
    );
  };
}

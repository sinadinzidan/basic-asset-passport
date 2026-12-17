import { renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { describe, expect, it } from 'vitest';

import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import { AssetClientContext } from '../../useAssetClient';
import { UsePlantNamesContext } from '../../usePlantNames';
import { useScenePlant } from '../useScenePlant';

describe(useScenePlant.name, () => {
  it('is pending with no plant while the plant names load', () => {
    const { result } = renderHook(() => useScenePlant('Ruwais'), {
      wrapper: makeWrapper(() => new Promise<string[]>(() => undefined)),
    });

    expect(result.current.isPending).toBe(true);
    expect(result.current.plantName).toBeUndefined();
  });

  it('finds the plant the scene is named after', async () => {
    const { result } = renderHook(() => useScenePlant('Ruwais'), {
      wrapper: makeWrapper(() => Promise.resolve(['Habshan', 'Ruwais'])),
    });

    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(result.current.plantName).toBe('Ruwais');
  });

  it('has no plant when the scene has no name', async () => {
    const { result } = renderHook(() => useScenePlant(undefined), {
      wrapper: makeWrapper(() => Promise.resolve(['Ruwais'])),
    });

    await waitFor(() => expect(result.current.isPending).toBe(false));

    expect(result.current.plantName).toBeUndefined();
  });
});

function makeWrapper(
  listPlantNames: () => Promise<string[]>,
): ComponentType<{ children: ReactNode }> {
  const QueryWrapper = makeQueryClientWrapper();
  const plantNames = { createAssetService: () => ({ listPlantNames }) };

  return function ScenePlantWrapper({ children }) {
    return (
      <AssetClientContext.Provider value={makeMockClient()}>
        <UsePlantNamesContext.Provider value={plantNames}>
          <QueryWrapper>{children}</QueryWrapper>
        </UsePlantNamesContext.Provider>
      </AssetClientContext.Provider>
    );
  };
}

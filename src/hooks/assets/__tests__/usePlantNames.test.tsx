import { renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeMockClient } from '../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../__mocks__/QueryClientWrapper';
import { AssetClientContext } from '../useAssetClient';
import { usePlantNames, UsePlantNamesContext, type PlantNameService } from '../usePlantNames';

describe(usePlantNames.name, () => {
  let service: PlantNameService;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    service = { listPlantNames: vi.fn(() => Promise.resolve(['Ruwais', 'Habshan'])) };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UsePlantNamesContext.Provider value={{ createAssetService: () => service }}>
        <QueryWrapper>
          <AssetClientContext.Provider value={makeMockClient()}>
            {children}
          </AssetClientContext.Provider>
        </QueryWrapper>
      </UsePlantNamesContext.Provider>
    );
  });

  it('is loading the plant names first', () => {
    vi.mocked(service.listPlantNames).mockReturnValue(new Promise(() => undefined));

    const { result } = renderHook(() => usePlantNames(), { wrapper });

    expect(result.current.isPending).toBe(true);
  });

  it('lists the plant names sorted by name', async () => {
    const { result } = renderHook(() => usePlantNames(), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(['Habshan', 'Ruwais']));
  });

  it('reports a failed read', async () => {
    vi.mocked(service.listPlantNames).mockRejectedValue(new Error('403 Forbidden'));

    const { result } = renderHook(() => usePlantNames(), { wrapper });

    await waitFor(() => expect(result.current.error?.message).toBe('403 Forbidden'));
  });
});

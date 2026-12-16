import { renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAssetPage } from '../../../../__mocks__/assets';
import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import type { AssetDiagramRepository } from '../../../../services/assets/diagrams/assetDiagramRepository';
import type { AssetDiagram } from '../../../../types/assetDiagram';
import { AssetClientContext } from '../../useAssetClient';
import { DiagramContext } from '../useDiagramContext';
import {
  UsePlantDiagramsContext,
  usePlantDiagrams,
  type PlantDiagramAssetService,
} from '../usePlantDiagrams';

const SCENE_ASSET = { space: 'asset-space', externalId: 'FLOC-1' };
const DIAGRAM: AssetDiagram = {
  key: 'file-space:PID-1',
  file: { space: 'file-space', externalId: 'PID-1' },
  name: 'PID-1',
  pages: [1],
};

describe(usePlantDiagrams.name, () => {
  let repository: AssetDiagramRepository;
  let assetService: PlantDiagramAssetService;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    repository = {
      findAssetDiagrams: vi.fn(),
      findDiagramPages: vi.fn(() =>
        Promise.resolve([{ file: DIAGRAM.file, pages: DIAGRAM.pages }]),
      ),
      nameDiagrams: vi.fn(() => Promise.resolve([DIAGRAM])),
      loadDiagram: vi.fn(),
    };
    assetService = { listAssets: vi.fn(() => Promise.resolve(makeAssetPage([]))) };
    const QueryWrapper = makeQueryClientWrapper();
    const deps = { createAssetService: () => assetService };

    wrapper = ({ children }) => (
      <QueryWrapper>
        <AssetClientContext.Provider value={makeMockClient()}>
          <UsePlantDiagramsContext.Provider value={deps}>
            <DiagramContext.Provider value={{ repository }}>{children}</DiagramContext.Provider>
          </UsePlantDiagramsContext.Provider>
        </AssetClientContext.Provider>
      </QueryWrapper>
    );
  });

  it('lists the P&IDs of the plant and the scene assets', async () => {
    const { result } = renderHook(
      () => usePlantDiagrams({ plantName: 'Ruwais', assetKeys: ['asset-space:FLOC-1'] }),
      { wrapper },
    );

    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual([DIAGRAM]));
    expect(assetService.listAssets).toHaveBeenCalledWith(undefined, 1000, 'Ruwais');
    expect(repository.findDiagramPages).toHaveBeenCalledWith([SCENE_ASSET]);
  });

  it('reports a failed lookup', async () => {
    vi.mocked(repository.findDiagramPages).mockRejectedValue(new Error('Forbidden'));

    const { result } = renderHook(
      () => usePlantDiagrams({ plantName: undefined, assetKeys: ['asset-space:FLOC-1'] }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('Forbidden');
  });

  it('waits while disabled', () => {
    const { result } = renderHook(
      () => usePlantDiagrams({ plantName: 'Ruwais', assetKeys: [], isEnabled: false }),
      { wrapper },
    );

    expect(result.current.isPending).toBe(false);
    expect(repository.findDiagramPages).not.toHaveBeenCalled();
  });
});

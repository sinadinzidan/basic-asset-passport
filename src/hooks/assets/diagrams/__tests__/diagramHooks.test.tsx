import { renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { assert, beforeEach, describe, expect, it, vi } from 'vitest';

import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import type { AssetDiagramRepository } from '../../../../services/assets/diagrams/assetDiagramRepository';
import type { AssetDiagram, DiagramDrawing } from '../../../../types/assetDiagram';
import { AssetClientContext } from '../../useAssetClient';
import { useAssetDiagrams } from '../useAssetDiagrams';
import { DiagramContext, useDiagramContext } from '../useDiagramContext';
import { useDiagramDrawing } from '../useDiagramDrawing';

const ASSET = { space: 'asset-space', externalId: 'FLOC-1' };
const FILE = { space: 'file-space', externalId: 'PID-1' };
const DIAGRAM: AssetDiagram = { key: 'file-space:PID-1', file: FILE, name: 'P&ID 1', pages: [1] };
const DRAWING: DiagramDrawing = {
  source: { type: 'instanceId', ...FILE },
  boxes: [],
};

describe('diagram hooks', () => {
  let repository: AssetDiagramRepository;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    repository = {
      findAssetDiagrams: vi.fn(() => Promise.resolve([DIAGRAM])),
      findDiagramPages: vi.fn(() => {
        assert.fail('Not used by these hooks');
      }),
      nameDiagrams: vi.fn(() => {
        assert.fail('Not used by these hooks');
      }),
      loadDiagram: vi.fn(() => Promise.resolve(DRAWING)),
    };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <QueryWrapper>
        <AssetClientContext.Provider value={makeMockClient()}>
          <DiagramContext.Provider value={{ repository }}>{children}</DiagramContext.Provider>
        </AssetClientContext.Provider>
      </QueryWrapper>
    );
  });

  it('finds the drawings that show the assets', async () => {
    const { result } = renderHook(() => useAssetDiagrams([ASSET]), { wrapper });

    expect(result.current.isPending).toBe(true);
    await waitFor(() => expect(result.current.data).toEqual([DIAGRAM]));
    expect(repository.findAssetDiagrams).toHaveBeenCalledWith([ASSET]);
  });

  it('reports a failed lookup', async () => {
    vi.mocked(repository.findAssetDiagrams).mockRejectedValue(new Error('Forbidden'));

    const { result } = renderHook(() => useAssetDiagrams([ASSET]), { wrapper });

    await waitFor(() => expect(result.current.isError).toBe(true));
    expect(result.current.error?.message).toBe('Forbidden');
  });

  it('loads the open drawing', async () => {
    const { result } = renderHook(() => useDiagramDrawing(FILE), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(DRAWING));
    expect(repository.loadDiagram).toHaveBeenCalledWith(FILE);
  });

  it('loads nothing while no drawing is open', () => {
    vi.mocked(repository.loadDiagram).mockImplementation(() => {
      assert.fail('No drawing should load');
    });

    const { result } = renderHook(() => useDiagramDrawing(undefined), { wrapper });

    expect(result.current.data).toBeUndefined();
  });

  it('needs a diagram context', () => {
    expect(() => renderHook(() => useDiagramContext())).toThrow(
      'useDiagramContext must be used inside a DiagramContext provider.',
    );
  });
});

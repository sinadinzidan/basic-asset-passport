import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAssetListItem } from '../../../../__mocks__/assets';
import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import { AssetClientContext } from '../../useAssetClient';
import {
  UseSceneAssetBranchesContext,
  useSceneAssetBranches,
  type SceneAssetBranchService,
} from '../useSceneAssetBranches';

const PUMP_KEY = 'instances:PUMP-1';
const BRANCH = { ...makeAssetListItem({ space: 'instances', externalId: 'PUMP-1' }), parent: null };

describe(useSceneAssetBranches.name, () => {
  let service: SceneAssetBranchService;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    service = { listAssetBranches: vi.fn(() => Promise.resolve([BRANCH])) };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UseSceneAssetBranchesContext.Provider value={{ createAssetService: () => service }}>
        <QueryWrapper>
          <AssetClientContext.Provider value={makeMockClient()}>
            {children}
          </AssetClientContext.Provider>
        </QueryWrapper>
      </UseSceneAssetBranchesContext.Provider>
    );
  });

  it('reads the branches of the assets linked in the scene', async () => {
    const { result } = renderHook(
      () =>
        useSceneAssetBranches({
          sceneKey: 'scene:a',
          assetKeys: [PUMP_KEY, 'bad'],
          labels: ['Pump 1'],
          plantName: 'Ruwais',
        }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.data).toEqual([BRANCH]));

    expect(service.listAssetBranches).toHaveBeenCalledWith(
      [{ space: 'instances', externalId: 'PUMP-1' }],
      ['Pump 1'],
      'Ruwais',
    );
    expect(result.current.isPending).toBe(false);
  });

  it('does not read while it is off', () => {
    const { result } = renderHook(
      () => useSceneAssetBranches({ sceneKey: 'scene:a', assetKeys: [PUMP_KEY], isEnabled: false }),
      { wrapper },
    );

    expect(service.listAssetBranches).not.toHaveBeenCalled();
    expect(result.current.data).toBeUndefined();
  });

  it('reports a failed read and retries it', async () => {
    vi.mocked(service.listAssetBranches)
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue([BRANCH]);
    const { result } = renderHook(
      () => useSceneAssetBranches({ sceneKey: 'scene:a', assetKeys: [PUMP_KEY] }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.error?.message).toBe('boom'));
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.data).toEqual([BRANCH]));
  });
});

import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeAssetListItem } from '../../../../__mocks__/assets';
import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import { makeTwinSceneAsset } from '../../../../__mocks__/threeD';
import { AssetClientContext } from '../../useAssetClient';
import {
  UseSceneCriticalityPinsContext,
  useSceneCriticalityPins,
  type SceneCriticalityService,
} from '../useSceneCriticalityPins';

const HIGH = 'A - High criticality';
const PUMP = makeTwinSceneAsset({
  assetKey: 'instances:PUMP-1',
  name: 'Pump 1',
  nodeId: 61,
  treeIndex: 110,
  revisionId: 111,
});
const SKID = makeTwinSceneAsset({ assetKey: 'not-an-instance', name: 'Skid 2', nodeId: 62 });
const REGISTER_PUMP = makeAssetListItem({
  space: 'instances',
  externalId: 'PUMP-1',
  name: 'Feed pump',
  abcIndicatorName: HIGH,
});

describe(useSceneCriticalityPins.name, () => {
  let service: SceneCriticalityService;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    service = { listHighCriticalityAssets: vi.fn(() => Promise.resolve([REGISTER_PUMP])) };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UseSceneCriticalityPinsContext.Provider value={{ createAssetService: () => service }}>
        <QueryWrapper>
          <AssetClientContext.Provider value={makeMockClient()}>
            {children}
          </AssetClientContext.Provider>
        </QueryWrapper>
      </UseSceneCriticalityPinsContext.Provider>
    );
  });

  it('reads the high-criticality register assets of the scene and pins their 3D objects', async () => {
    // Arrange
    const { result } = renderHook(
      () =>
        useSceneCriticalityPins({
          sceneKey: 'scene:a',
          assets: [PUMP, SKID],
          plantName: 'Ruwais',
          isEnabled: true,
        }),
      { wrapper },
    );

    // Act
    await waitFor(() => expect(result.current.data).toHaveLength(1));

    // Assert
    expect(service.listHighCriticalityAssets).toHaveBeenCalledWith(
      [{ space: 'instances', externalId: 'PUMP-1' }],
      ['Pump 1', 'PUMP-1', 'Skid 2', 'not-an-instance'],
      'Ruwais',
    );
    expect(result.current.data).toEqual([
      {
        key: '111:61',
        assetKey: 'instances:PUMP-1',
        revisionId: 111,
        nodeId: 61,
        treeIndex: 110,
        name: 'Feed pump',
        criticality: HIGH,
      },
    ]);
    expect(result.current.isPending).toBe(false);
  });

  it('does not read while it is off', () => {
    const { result } = renderHook(
      () => useSceneCriticalityPins({ sceneKey: 'scene:a', assets: [PUMP], isEnabled: false }),
      { wrapper },
    );

    expect(service.listHighCriticalityAssets).not.toHaveBeenCalled();
    expect(result.current.data).toBeUndefined();
    expect(result.current.isPending).toBe(false);
  });

  it('reports a failed read and retries it', async () => {
    vi.mocked(service.listHighCriticalityAssets)
      .mockRejectedValueOnce(new Error('boom'))
      .mockResolvedValue([REGISTER_PUMP]);
    const { result } = renderHook(
      () => useSceneCriticalityPins({ sceneKey: 'scene:a', assets: [PUMP], isEnabled: true }),
      { wrapper },
    );

    await waitFor(() => expect(result.current.error?.message).toBe('boom'));
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.data).toHaveLength(1));
  });
});

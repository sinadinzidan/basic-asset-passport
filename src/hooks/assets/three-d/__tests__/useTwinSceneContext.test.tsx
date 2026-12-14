import { act, renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import type { ThreeDModelRepository } from '../../../../services/assets/three-d/threeDModelRepository';
import type { TwinAsset, TwinContext, TwinModelReference } from '../../../../types/twin';
import { useTwinSceneContext } from '../useTwinSceneContext';

const PROCESS: TwinModelReference = { modelId: 1, revisionId: 11 };
const UTILITIES: TwinModelReference = { modelId: 2, revisionId: 22 };
const PUMP = buildAsset('energy_instances:pump', 61);
const COOLER = buildAsset('energy_instances:cooler', 62);

describe(useTwinSceneContext.name, () => {
  it('is loading until every model of the scene is read', () => {
    const loadContext = vi.fn<ThreeDModelRepository['loadContext']>(
      () => new Promise<TwinContext>(() => undefined),
    );

    const { result } = render([PROCESS, UTILITIES], loadContext);

    expect(result.current.isPending).toBe(true);
    expect(result.current.data).toBeUndefined();
  });

  it("joins every model's assets and mappings, each marked with its revision", async () => {
    const loadContext = vi.fn<ThreeDModelRepository['loadContext']>((reference) =>
      Promise.resolve(contextFor(reference.revisionId === PROCESS.revisionId ? PUMP : COOLER)),
    );

    const { result } = render([PROCESS, UTILITIES], loadContext);

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.data?.assets).toEqual([
      { ...PUMP, revisionId: 11 },
      { ...COOLER, revisionId: 22 },
    ]);
    expect(result.current.data?.mappings.map((mapping) => mapping.revisionId)).toEqual([11, 22]);
  });

  it('reads each model by its id and revision only, without its placement in the scene', async () => {
    const loadContext = vi.fn<ThreeDModelRepository['loadContext']>(() =>
      Promise.resolve(contextFor(PUMP)),
    );
    const placed = { ...PROCESS, transform: { translation: { x: 1, y: 2, z: 3 } } };

    const { result } = render([placed], loadContext);

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(loadContext).toHaveBeenCalledWith(PROCESS);
  });

  it('gives the error of a model that cannot be read, and reads it again on retry', async () => {
    const loadContext = vi
      .fn<ThreeDModelRepository['loadContext']>()
      .mockResolvedValueOnce(contextFor(PUMP))
      .mockRejectedValueOnce(new Error('403 Forbidden'))
      .mockResolvedValue(contextFor(COOLER));

    const { result } = render([PROCESS, UTILITIES], loadContext);

    await waitFor(() => expect(result.current.error?.message).toBe('403 Forbidden'));
    act(() => result.current.retry());

    await waitFor(() => expect(result.current.data?.assets).toHaveLength(2));
    expect(loadContext).toHaveBeenCalledTimes(3);
  });

  it('has nothing to show for a scene with no model', () => {
    const { result } = render([], vi.fn());

    expect(result.current.isPending).toBe(false);
    expect(result.current.data).toEqual({ assets: [], mappings: [] });
  });
});

function render(
  references: TwinModelReference[],
  loadContext: ThreeDModelRepository['loadContext'],
) {
  return renderHook(() => useTwinSceneContext(references), {
    wrapper: makeThreeDWrapper({ modelRepository: { loadContext } }),
  });
}

function contextFor(asset: TwinAsset): TwinContext {
  return {
    assets: [asset],
    mappings: [
      {
        assetKey: asset.assetKey,
        nodeId: asset.nodeId,
        treeIndex: asset.treeIndex,
        subtreeSize: 1,
      },
    ],
  };
}

function buildAsset(assetKey: string, nodeId: number): TwinAsset {
  return {
    assetKey,
    name: assetKey,
    metadata: [],
    nodeId,
    treeIndex: nodeId,
    subtreeSize: 1,
    mappedNodeCount: 1,
  };
}

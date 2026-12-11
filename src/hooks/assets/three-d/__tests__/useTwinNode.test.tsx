import { renderHook, waitFor } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

import { makeThreeDWrapper } from '../../../../__mocks__/ThreeDTestWrapper';
import type { ThreeDModelRepository } from '../../../../services/assets/three-d/threeDModelRepository';
import { useTwinNode } from '../useTwinNode';

const REFERENCE = { modelId: 7, revisionId: 11 };
const NODE = {
  nodeId: 60,
  treeIndex: 100,
  name: 'Cooler',
  depth: 3,
  subtreeSize: 10,
  properties: [],
};

describe(useTwinNode.name, () => {
  it('gives the picked node', async () => {
    const getNode = vi.fn<ThreeDModelRepository['getNode']>(() => Promise.resolve(NODE));
    const wrapper = makeThreeDWrapper({ modelRepository: { getNode } });

    const { result } = renderHook(() => useTwinNode(REFERENCE, NODE.nodeId), { wrapper });

    await waitFor(() => expect(result.current.data).toEqual(NODE));
    expect(getNode).toHaveBeenCalledWith(REFERENCE, NODE.nodeId);
  });

  it('gives no node, without failing, when the revision does not have it', async () => {
    const getNode = vi.fn<ThreeDModelRepository['getNode']>(() => Promise.resolve(undefined));
    const wrapper = makeThreeDWrapper({ modelRepository: { getNode } });

    const { result } = renderHook(() => useTwinNode(REFERENCE, NODE.nodeId), { wrapper });

    await waitFor(() => expect(result.current.isPending).toBe(false));
    expect(result.current.isError).toBe(false);
    expect(result.current.data).toBeUndefined();
  });

  it('gives the error when the node cannot be read', async () => {
    const getNode = vi.fn<ThreeDModelRepository['getNode']>(() =>
      Promise.reject(new Error('Forbidden')),
    );
    const wrapper = makeThreeDWrapper({ modelRepository: { getNode } });

    const { result } = renderHook(() => useTwinNode(REFERENCE, NODE.nodeId), { wrapper });

    await waitFor(() => expect(result.current.error?.message).toBe('Forbidden'));
  });

  it('waits, without reading, while nothing is picked', () => {
    const getNode = vi.fn<ThreeDModelRepository['getNode']>();
    const wrapper = makeThreeDWrapper({ modelRepository: { getNode } });

    renderHook(() => useTwinNode(REFERENCE, undefined), { wrapper });

    expect(getNode).not.toHaveBeenCalled();
  });
});

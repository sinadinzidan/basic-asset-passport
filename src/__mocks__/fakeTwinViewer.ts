import { Box3, Vector3 } from 'three';
import { vi } from 'vitest';

import { TwinModelKind } from '../enums/twinModelKind';
import type { TwinSceneModel } from '../types/scene';
import type { TwinModelPort, TwinViewerPort } from '../types/twinViewer';

export const buildFakeTwinViewer = (): TwinViewerPort => {
  const model: TwinModelPort = {
    revisionId: 1,
    mapTreeIndexToNodeId: vi.fn(() => Promise.resolve(1)),
    mapNodeIdToTreeIndex: vi.fn(() => Promise.resolve(1)),
    getNodeBox: vi.fn(() => Promise.resolve(new Box3())),
    getNodeBoxes: vi.fn((nodeIds: number[]) =>
      Promise.resolve(
        nodeIds.map((nodeId) => new Box3(new Vector3(nodeId, 0, 0), new Vector3(nodeId + 1, 1, 1))),
      ),
    ),
    getSubtreeRange: vi.fn(() => Promise.resolve({ from: 1, count: 1 })),
    highlight: vi.fn(() => Promise.resolve()),
    setGhosted: vi.fn(),
    setHovered: vi.fn(),
  };

  return {
    determineModelKind: vi.fn(() => Promise.resolve(TwinModelKind.CAD)),
    loadCadModel: vi.fn((scene: TwinSceneModel) =>
      Promise.resolve({ ...model, revisionId: scene.revisionId }),
    ),
    removeModel: vi.fn(),
    onClick: vi.fn(() => vi.fn()),
    pick: vi.fn(() => Promise.resolve(undefined)),
    fitToModels: vi.fn(),
    getModelsBox: vi.fn(() => new Box3()),
    getCameraPosition: vi.fn(() => new Vector3()),
    setCamera: vi.fn(),
    fitToBox: vi.fn(),
    setBackground: vi.fn(),
    onCameraChange: vi.fn(() => vi.fn()),
    onPointerMove: vi.fn(() => vi.fn()),
    setPointerCursor: vi.fn(),
    projectToScreen: vi.fn(() => ({ x: 0.5, y: 0.5 })),
    viewportSize: vi.fn(() => ({ width: 800, height: 600 })),
    dispose: vi.fn(),
  };
};

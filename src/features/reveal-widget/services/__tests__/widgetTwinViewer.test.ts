import { DefaultNodeAppearance, NumericRange, type CogniteCadModel } from '@cognite/reveal';
import type { Reveal3DResourceHandle } from '@cognite/reveal-widget';
import { Box3, Color, Quaternion, Vector2, Vector3 } from 'three';
import { assert, beforeEach, describe, expect, it, vi } from 'vitest';

import {
  makeTwinScene,
  makeTwinSceneModel,
  PLATFORM_MODEL,
  UTILITIES_MODEL,
} from '../../../../__mocks__/threeD';
import { TwinModelKind } from '../../../../enums/twinModelKind';
import type { TwinScene } from '../../../../types/scene';
import type { TwinModelPort } from '../../../../types/twinViewer';
import type {
  MountedWidgetViewer,
  WidgetCameraController,
  WidgetRevealViewer,
} from '../../types/revealWidget';
import type { WidgetControllerSession } from '../widgetControllerSession';
import { createWidgetTwinViewer, type WidgetTwinViewerOptions } from '../widgetTwinViewer';

describe(createWidgetTwinViewer.name, () => {
  let models: CogniteCadModel[];
  let viewer: WidgetRevealViewer;
  let session: WidgetControllerSession;
  let sceneHandle: Reveal3DResourceHandle;
  let cadHandle: Reveal3DResourceHandle;
  let container: HTMLElement;
  let mounted: MountedWidgetViewer;
  let scene: TwinScene | undefined;
  let cameraController: WidgetCameraController;

  beforeEach(() => {
    models = [];
    viewer = makeViewer(() => models);
    sceneHandle = { remove: vi.fn(() => true) };
    cadHandle = { remove: vi.fn(() => true) };
    session = {
      addScene: vi.fn(() => {
        models = [makeCadModel(PLATFORM_MODEL.revisionId)];

        return Promise.resolve(sceneHandle);
      }),
      addCadModel: vi.fn(() => {
        models = [...models, makeCadModel(UTILITIES_MODEL.revisionId)];

        return Promise.resolve(cadHandle);
      }),
      release: vi.fn(),
      dispose: vi.fn(),
    };
    container = document.createElement('div');
    cameraController = makeCameraController();
    mounted = {
      viewer,
      controller: { addResource: vi.fn(), cameraController },
      host: container,
      unmount: vi.fn(),
    };
    scene = makeTwinScene();
  });

  it('reports CAD models as CAD and anything else as unsupported', async () => {
    vi.mocked(viewer.determineModelType)
      .mockResolvedValueOnce('cad')
      .mockResolvedValueOnce('pointcloud');

    const twinViewer = createWidgetTwinViewer(makeOptions());

    await expect(twinViewer.determineModelKind(PLATFORM_MODEL)).resolves.toBe(TwinModelKind.CAD);
    await expect(twinViewer.determineModelKind(PLATFORM_MODEL)).resolves.toBe(
      TwinModelKind.UNSUPPORTED,
    );
  });

  it('loads the selected scene once through the widget for every model in it', async () => {
    scene = makeTwinScene({
      models: [makeTwinSceneModel(PLATFORM_MODEL), makeTwinSceneModel(UTILITIES_MODEL)],
    });
    vi.mocked(session.addScene).mockImplementation(() => {
      models = [makeCadModel(PLATFORM_MODEL.revisionId), makeCadModel(UTILITIES_MODEL.revisionId)];

      return Promise.resolve(sceneHandle);
    });

    const twinViewer = createWidgetTwinViewer(makeOptions());

    const loaded = await Promise.all([
      twinViewer.loadCadModel(makeTwinSceneModel(PLATFORM_MODEL)),
      twinViewer.loadCadModel(makeTwinSceneModel(UTILITIES_MODEL)),
    ]);

    expect(loaded.map((model) => model.revisionId)).toEqual([
      PLATFORM_MODEL.revisionId,
      UTILITIES_MODEL.revisionId,
    ]);
    expect(session.addScene).toHaveBeenCalledTimes(1);
    expect(session.addScene).toHaveBeenCalledWith({ space: 'scene', externalId: 'platform' });
    expect(session.addCadModel).not.toHaveBeenCalled();
  });

  it('leaves a scene model where the scene placed it', async () => {
    const twinViewer = createWidgetTwinViewer(makeOptions());

    await twinViewer.loadCadModel(makeTwinSceneModel(PLATFORM_MODEL));

    expect(findCadModel(PLATFORM_MODEL.revisionId).setModelTransformation).not.toHaveBeenCalled();
  });

  it('adds a model outside the selected scene on its own and places it with its transform', async () => {
    const twinViewer = createWidgetTwinViewer(makeOptions());

    const loaded = await twinViewer.loadCadModel(makeTwinSceneModel(UTILITIES_MODEL));

    expect(loaded.revisionId).toBe(UTILITIES_MODEL.revisionId);
    expect(session.addCadModel).toHaveBeenCalledWith(makeTwinSceneModel(UTILITIES_MODEL));
    expect(findCadModel(UTILITIES_MODEL.revisionId).setModelTransformation).toHaveBeenCalled();
  });

  it('adds models on their own when no scene is selected', async () => {
    scene = undefined;

    const twinViewer = createWidgetTwinViewer(makeOptions());

    await twinViewer.loadCadModel(makeTwinSceneModel(UTILITIES_MODEL));

    expect(session.addScene).not.toHaveBeenCalled();
    expect(session.addCadModel).toHaveBeenCalledTimes(1);
  });

  it('fails when the widget never shows the model', async () => {
    vi.mocked(session.addScene).mockResolvedValue(sceneHandle);

    const delay = vi.fn(() => Promise.resolve());
    const twinViewer = createWidgetTwinViewer(makeOptions({ delay }));

    await expect(twinViewer.loadCadModel(makeTwinSceneModel(PLATFORM_MODEL))).rejects.toThrow(
      'The Reveal widget did not show the CAD model of revision 111.',
    );
    expect(delay).toHaveBeenCalled();
  });

  it('loads the scene again after its models were removed', async () => {
    const twinViewer = createWidgetTwinViewer(makeOptions());
    const loaded = await twinViewer.loadCadModel(makeTwinSceneModel(PLATFORM_MODEL));

    twinViewer.removeModel(loaded);
    await twinViewer.loadCadModel(makeTwinSceneModel(PLATFORM_MODEL));

    expect(session.release).toHaveBeenCalledWith(sceneHandle);
    expect(session.addScene).toHaveBeenCalledTimes(2);
  });

  it('ignores a model port it did not create', () => {
    const twinViewer = createWidgetTwinViewer(makeOptions());

    twinViewer.removeModel(makeForeignPort());

    expect(session.release).not.toHaveBeenCalled();
  });

  it('reports a click without a drag at its offset in the viewer', () => {
    const handler = vi.fn();
    const twinViewer = createWidgetTwinViewer(makeOptions());
    const unsubscribe = twinViewer.onClick(handler);

    pointer(container, 'pointerdown', 40, 30);
    pointer(container, 'pointerup', 41, 30);
    unsubscribe();
    pointer(container, 'pointerdown', 40, 30);
    pointer(container, 'pointerup', 40, 30);

    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler).toHaveBeenCalledWith(41, 30);
  });

  it('does not treat a camera drag as a click', () => {
    const handler = vi.fn();
    const twinViewer = createWidgetTwinViewer(makeOptions());

    twinViewer.onClick(handler);
    pointer(container, 'pointerdown', 40, 30);
    pointer(container, 'pointerup', 140, 30);

    expect(handler).not.toHaveBeenCalled();
  });

  it('reports hover positions and the pointer leaving the viewer', () => {
    const handler = vi.fn();
    const twinViewer = createWidgetTwinViewer(makeOptions());

    twinViewer.onPointerMove(handler);
    pointer(container, 'pointermove', 12, 8);
    pointer(container, 'pointerleave', 0, 0);

    expect(handler).toHaveBeenNthCalledWith(1, { offsetX: 12, offsetY: 8 });
    expect(handler).toHaveBeenNthCalledWith(2, undefined);
  });

  it('picks the CAD node under the pointer', async () => {
    const twinViewer = createWidgetTwinViewer(makeOptions());
    const point = new Vector3(1, 2, 3);

    vi.mocked(viewer.getIntersectionFromPixel).mockResolvedValue({
      type: 'cad',
      model: makeCadModel(PLATFORM_MODEL.revisionId),
      treeIndex: 7,
      point,
      distanceToCamera: 1,
    });

    await expect(twinViewer.pick(5, 6)).resolves.toEqual({
      revisionId: PLATFORM_MODEL.revisionId,
      treeIndex: 7,
      point,
    });
  });

  it('picks nothing where the pointer hits no CAD node', async () => {
    const twinViewer = createWidgetTwinViewer(makeOptions());

    vi.mocked(viewer.getIntersectionFromPixel).mockResolvedValue(null);

    await expect(twinViewer.pick(5, 6)).resolves.toBeUndefined();
  });

  it('projects points to normalized screen positions and reads the viewer size', () => {
    Object.defineProperty(container, 'clientWidth', { value: 800 });
    Object.defineProperty(container, 'clientHeight', { value: 600 });
    vi.mocked(viewer.worldToScreen).mockReturnValue(new Vector2(0.25, 0.75));

    const twinViewer = createWidgetTwinViewer(makeOptions());

    expect(twinViewer.projectToScreen(new Vector3())).toEqual({ x: 0.25, y: 0.75 });
    expect(twinViewer.viewportSize()).toEqual({ width: 800, height: 600 });
  });

  it('reads and sets the camera through the widget camera controller', () => {
    const position = new Vector3(1, 2, 3);

    vi.mocked(cameraController.getCameraState).mockReturnValue({
      position,
      target: new Vector3(),
      rotation: new Quaternion(),
    });

    const twinViewer = createWidgetTwinViewer(makeOptions());

    twinViewer.setCamera({ position: { x: 0, y: 0, z: 10 }, rotation: { x: 0, y: 0, z: 0 } });

    expect(cameraController.setCameraState).toHaveBeenCalledTimes(1);
    expect(twinViewer.getCameraPosition()).toBe(position);
  });

  it('fits to a box and paints the background through the widget viewer', () => {
    const twinViewer = createWidgetTwinViewer(makeOptions());
    const box = new Box3(new Vector3(), new Vector3(1, 1, 1));

    twinViewer.fitToBox(box);
    twinViewer.setBackground(new Color(0x000000));

    expect(viewer.fitCameraToBoundingBox).toHaveBeenCalledWith(
      box,
      expect.any(Number),
      expect.any(Number),
    );
    expect(viewer.setBackgroundColor).toHaveBeenCalled();
  });

  it('shows a pointer cursor over pickable nodes', () => {
    const twinViewer = createWidgetTwinViewer(makeOptions());

    twinViewer.setPointerCursor(true);

    expect(container.style.cursor).toBe('pointer');
  });

  it('releases its resources and unmounts the widget without disposing its viewer', () => {
    const twinViewer = createWidgetTwinViewer(makeOptions());

    twinViewer.dispose();

    expect(session.dispose).toHaveBeenCalledTimes(1);
    expect(mounted.unmount).toHaveBeenCalledTimes(1);
  });

  describe('model port', () => {
    it('ghosts and restores the model', async () => {
      const twinViewer = createWidgetTwinViewer(makeOptions());
      const loaded = await twinViewer.loadCadModel(makeTwinSceneModel(PLATFORM_MODEL));
      const cadModel = findCadModel(PLATFORM_MODEL.revisionId);

      loaded.setGhosted(true);
      loaded.setGhosted(false);

      expect(cadModel.setDefaultNodeAppearance).toHaveBeenNthCalledWith(
        1,
        DefaultNodeAppearance.Ghosted,
      );
      expect(cadModel.setDefaultNodeAppearance).toHaveBeenNthCalledWith(
        2,
        DefaultNodeAppearance.Default,
      );
    });

    it('highlights a subtree and clears the previous highlight', async () => {
      const twinViewer = createWidgetTwinViewer(makeOptions());
      const loaded = await twinViewer.loadCadModel(makeTwinSceneModel(PLATFORM_MODEL));
      const cadModel = findCadModel(PLATFORM_MODEL.revisionId);

      await loaded.highlight(4);
      await loaded.highlight(undefined);

      expect(cadModel.assignStyledNodeCollection).toHaveBeenCalledTimes(1);
      expect(cadModel.unassignStyledNodeCollection).toHaveBeenCalledTimes(1);
    });

    it('tints the hovered range and clears it', async () => {
      const twinViewer = createWidgetTwinViewer(makeOptions());
      const loaded = await twinViewer.loadCadModel(makeTwinSceneModel(PLATFORM_MODEL));
      const cadModel = findCadModel(PLATFORM_MODEL.revisionId);

      loaded.setHovered({ from: 2, count: 3 });
      loaded.setHovered(undefined);

      expect(cadModel.assignStyledNodeCollection).toHaveBeenCalledTimes(1);
      expect(cadModel.unassignStyledNodeCollection).toHaveBeenCalledTimes(1);
    });

    it('maps nodes and reads their boxes from the CAD model', async () => {
      const twinViewer = createWidgetTwinViewer(makeOptions());
      const loaded = await twinViewer.loadCadModel(makeTwinSceneModel(PLATFORM_MODEL));

      await expect(loaded.mapTreeIndexToNodeId(4)).resolves.toBe(40);
      await expect(loaded.mapNodeIdToTreeIndex(40)).resolves.toBe(4);
      await expect(loaded.getSubtreeRange(4)).resolves.toEqual({ from: 4, count: 2 });
      await expect(loaded.getNodeBoxes([40])).resolves.toHaveLength(1);
      await expect(loaded.getNodeBox(4)).resolves.toBeInstanceOf(Box3);
    });
  });

  function makeOptions(overrides: Partial<WidgetTwinViewerOptions> = {}): WidgetTwinViewerOptions {
    return {
      mounted,
      session,
      getScene: () => scene,
      delay: () => Promise.resolve(),
      ...overrides,
    };
  }

  function findCadModel(revisionId: number): CogniteCadModel {
    const found = models.find((model) => model.revisionId === revisionId);

    if (!found) assert.fail(`No CAD model for revision ${revisionId}`);

    return found;
  }
});

function makeViewer(readModels: () => CogniteCadModel[]): WidgetRevealViewer {
  return {
    get models() {
      return readModels();
    },
    determineModelType: vi.fn(() => Promise.resolve('cad')),
    getIntersectionFromPixel: vi.fn(() => Promise.resolve(null)),
    fitCameraToModels: vi.fn(),
    fitCameraToBoundingBox: vi.fn(),
    setBackgroundColor: vi.fn(),
    on: vi.fn(),
    off: vi.fn(),
    worldToScreen: vi.fn(() => null),
  } as Partial<WidgetRevealViewer> as WidgetRevealViewer;
}

function makeCadModel(revisionId: number): CogniteCadModel {
  return {
    type: 'cad',
    revisionId,
    setModelTransformation: vi.fn(),
    setDefaultNodeAppearance: vi.fn(),
    assignStyledNodeCollection: vi.fn(),
    unassignStyledNodeCollection: vi.fn(),
    mapTreeIndexToNodeId: vi.fn(() => Promise.resolve(40)),
    mapNodeIdToTreeIndex: vi.fn(() => Promise.resolve(4)),
    getSubtreeTreeIndices: vi.fn(() => Promise.resolve(new NumericRange(4, 2))),
    getBoundingBoxByTreeIndex: vi.fn(() => Promise.resolve(new Box3())),
    getBoundingBoxesByNodeIds: vi.fn((nodeIds: number[]) =>
      Promise.resolve(nodeIds.map(() => new Box3())),
    ),
    getModelBoundingBox: vi.fn(() => new Box3()),
  } as Partial<CogniteCadModel> as CogniteCadModel;
}

function makeForeignPort(): TwinModelPort {
  return {
    revisionId: 1,
    mapTreeIndexToNodeId: vi.fn(),
    mapNodeIdToTreeIndex: vi.fn(),
    getNodeBox: vi.fn(),
    getNodeBoxes: vi.fn(),
    getSubtreeRange: vi.fn(),
    setHovered: vi.fn(),
    highlight: vi.fn(),
    setGhosted: vi.fn(),
  };
}

function pointer(target: HTMLElement, type: string, clientX: number, clientY: number): void {
  target.dispatchEvent(new PointerEvent(type, { clientX, clientY }));
}

function makeCameraController(): WidgetCameraController {
  return {
    getCameraState: vi.fn(() => ({
      position: new Vector3(),
      target: new Vector3(),
      rotation: new Quaternion(),
    })),
    setCameraState: vi.fn(),
  };
}

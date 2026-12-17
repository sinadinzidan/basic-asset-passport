import { Box3, Color, Vector3 } from 'three';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { TwinLoadPhase } from '../../../enums/twinLoadPhase';
import { TwinModelKind } from '../../../enums/twinModelKind';
import type { FrameScheduler, TwinModelPort, TwinViewerPort } from '../../../types/twinViewer';
import { createTwinRuntime, TwinRuntime, type TwinRuntimeOptions } from '../twinRuntime';

const NO_TURN = { x: 0, y: 0, z: 0 };
const TRANSFORM = { translation: NO_TURN, rotation: NO_TURN, scale: { x: 1, y: 1, z: 1 } };
const PROCESS = { modelId: 1, revisionId: 10, transform: TRANSFORM };
const UTILITIES = { modelId: 2, revisionId: 20, transform: TRANSFORM };
const SCENE = { models: [PROCESS] };
const SELECTION = { revisionId: 10, nodeId: 9044 };
const NODE_BOX = new Box3(new Vector3(2, 0, 2), new Vector3(4, 6, 4));
const VIEWPORT = { width: 800, height: 600 };
const MODEL_BOX = new Box3(new Vector3(0, 0, 0), new Vector3(10, 10, 10));

describe(TwinRuntime.name, () => {
  let viewer: FakeViewer;
  let model: TwinModelPort;
  let frames: FrameScheduler;
  let options: TwinRuntimeOptions;

  beforeEach(() => {
    model = buildModel();
    viewer = buildViewer(model);
    frames = { request: vi.fn(() => 7), cancel: vi.fn() };
    options = {
      viewer,
      frames,
      background: new Color(0x000000),
      onPick: vi.fn(),
      onPhase: vi.fn(),
      placeCallout: vi.fn(),
    };
  });

  it('is created by its factory', () => {
    expect(createTwinRuntime(options)).toBeInstanceOf(TwinRuntime);
  });

  it("loads the scene's CAD model, frames it and reports ready", async () => {
    const runtime = new TwinRuntime(options);

    await runtime.load(SCENE);

    expect(viewer.loadCadModel).toHaveBeenCalledWith(PROCESS);
    expect(viewer.fitToModels).toHaveBeenCalledWith([model]);
    expect(vi.mocked(options.onPhase).mock.calls.map(([phase]) => phase)).toEqual([
      TwinLoadPhase.LOADING,
      TwinLoadPhase.READY,
    ]);
    expect(frames.request).toHaveBeenCalled();
  });

  it('loads every CAD model of the scene and opens on its saved camera', async () => {
    const utilities = buildModel(20);
    const camera = { position: { x: 1, y: 2, z: 3 }, rotation: NO_TURN };

    vi.mocked(viewer.loadCadModel).mockResolvedValueOnce(model).mockResolvedValueOnce(utilities);
    vi.mocked(viewer.projectToScreen).mockImplementation(spreadOverHalfTheScreen);

    await new TwinRuntime(options).load({ models: [PROCESS, UTILITIES], camera });

    expect(viewer.loadCadModel).toHaveBeenCalledWith(UTILITIES);
    expect(viewer.setCamera).toHaveBeenCalledWith(camera);
    expect(viewer.fitToModels).not.toHaveBeenCalled();
    expect(options.onPhase).toHaveBeenLastCalledWith(TwinLoadPhase.READY);
  });

  it('frames the models instead when the saved camera leaves them off screen', async () => {
    const camera = { position: { x: 1, y: 2, z: 3 }, rotation: NO_TURN };

    vi.mocked(viewer.projectToScreen).mockReturnValue(undefined);

    await new TwinRuntime(options).load({ ...SCENE, camera });

    expect(viewer.setCamera).toHaveBeenCalledWith(camera);
    expect(viewer.getModelsBox).toHaveBeenCalledWith([model]);
    expect(viewer.fitToModels).toHaveBeenCalledWith([model]);
  });

  it('frames the models instead when the saved camera shrinks them to a dot', async () => {
    const camera = { position: { x: 1, y: 2, z: 3 }, rotation: NO_TURN };

    vi.mocked(viewer.projectToScreen).mockReturnValue({ x: 0.5, y: 0.5 });

    await new TwinRuntime(options).load({ ...SCENE, camera });

    expect(viewer.fitToModels).toHaveBeenCalledWith([model]);
  });

  it('skips the models that are not CAD and shows the rest', async () => {
    vi.mocked(viewer.determineModelKind).mockImplementation((reference) =>
      Promise.resolve(reference.revisionId === 20 ? TwinModelKind.UNSUPPORTED : TwinModelKind.CAD),
    );

    await new TwinRuntime(options).load({ models: [PROCESS, UTILITIES] });

    expect(viewer.loadCadModel).toHaveBeenCalledTimes(1);
    expect(viewer.fitToModels).toHaveBeenCalledWith([model]);
    expect(options.onPhase).toHaveBeenLastCalledWith(TwinLoadPhase.READY);
  });

  it('shows the models that load when another fails', async () => {
    vi.mocked(viewer.loadCadModel)
      .mockResolvedValueOnce(model)
      .mockRejectedValueOnce(new Error('403 Forbidden'));

    await new TwinRuntime(options).load({ models: [PROCESS, UTILITIES] });

    expect(viewer.fitToModels).toHaveBeenCalledWith([model]);
    expect(options.onPhase).toHaveBeenLastCalledWith(TwinLoadPhase.READY);
  });

  it('frames the models only once the viewport has a size, so the camera fits the real view', async () => {
    // Arrange
    vi.mocked(viewer.viewportSize).mockReturnValue({ width: 0, height: 0 });
    await new TwinRuntime(options).load(SCENE);
    const tick = vi.mocked(frames.request).mock.calls[0][0];

    // Act
    tick(16);
    const framedWithoutSize = vi.mocked(viewer.fitToModels).mock.calls.length;

    vi.mocked(viewer.viewportSize).mockReturnValue(VIEWPORT);
    tick(32);
    const framedOnFirstSizedFrame = vi.mocked(viewer.fitToModels).mock.calls.length;

    tick(48);

    // Assert
    expect(framedWithoutSize).toBe(0);
    expect(framedOnFirstSizedFrame).toBe(0);
    expect(viewer.fitToModels).toHaveBeenCalledTimes(1);
    expect(viewer.fitToModels).toHaveBeenCalledWith([model]);
  });

  it('frames the models once more after the view has settled for two frames', async () => {
    await new TwinRuntime(options).load(SCENE);
    const tick = vi.mocked(frames.request).mock.calls[0][0];

    tick(16);
    tick(32);
    tick(48);

    expect(viewer.fitToModels).toHaveBeenCalledTimes(2);
  });

  it('keeps the zoom on the selected asset when the view settles', async () => {
    const runtime = new TwinRuntime(options);

    await runtime.selectNode(SELECTION);
    await runtime.load(SCENE);
    const tick = vi.mocked(frames.request).mock.calls[0][0];

    tick(16);
    tick(32);

    expect(viewer.fitToModels).toHaveBeenCalledTimes(1);
    expect(viewer.fitToBox).toHaveBeenLastCalledWith(NODE_BOX);
  });

  it('says a scene with no model is not supported', async () => {
    await new TwinRuntime(options).load({ models: [] });

    expect(options.onPhase).toHaveBeenLastCalledWith(TwinLoadPhase.UNSUPPORTED);
  });

  it('picks and highlights in the model that was clicked, clearing the others', async () => {
    const utilities = buildModel(20);
    const runtime = new TwinRuntime(options);

    vi.mocked(viewer.loadCadModel).mockResolvedValueOnce(model).mockResolvedValueOnce(utilities);
    await runtime.load({ models: [PROCESS, UTILITIES] });
    vi.mocked(viewer.pick).mockResolvedValueOnce({
      revisionId: 20,
      treeIndex: 7,
      point: new Vector3(),
    });

    await viewer.click(1, 1);
    await runtime.selectNode({ revisionId: 20, nodeId: 9007 });

    expect(utilities.mapTreeIndexToNodeId).toHaveBeenCalledWith(7);
    expect(model.mapTreeIndexToNodeId).not.toHaveBeenCalled();
    expect(options.onPick).toHaveBeenLastCalledWith({ revisionId: 20, nodeId: 9007, treeIndex: 7 });
    expect(utilities.highlight).toHaveBeenLastCalledWith(7);
    expect(model.highlight).toHaveBeenLastCalledWith(undefined);
  });

  it('frames the whole scene again from Home, or returns to its saved camera', async () => {
    const camera = { position: { x: 1, y: 2, z: 3 }, rotation: NO_TURN };
    const runtime = new TwinRuntime(options);

    await runtime.load(SCENE);
    runtime.focusModel();
    expect(viewer.fitToModels).toHaveBeenLastCalledWith([model]);

    await runtime.load({ ...SCENE, camera });
    runtime.focusModel();
    expect(viewer.setCamera).toHaveBeenCalledTimes(2);
  });

  it('does not load revisions that are not CAD', async () => {
    vi.mocked(viewer.determineModelKind).mockResolvedValue(TwinModelKind.UNSUPPORTED);
    await new TwinRuntime(options).load(SCENE);
    expect(viewer.loadCadModel).not.toHaveBeenCalled();
    expect(options.onPhase).toHaveBeenLastCalledWith(TwinLoadPhase.UNSUPPORTED);
  });

  it('reports a failed load with its error', async () => {
    vi.mocked(viewer.loadCadModel).mockRejectedValue(new Error('403 Forbidden'));
    await new TwinRuntime(options).load(SCENE);
    expect(options.onPhase).toHaveBeenLastCalledWith(
      TwinLoadPhase.FAILED,
      new Error('403 Forbidden'),
    );
  });

  it('drops a slow older load when a newer one starts', async () => {
    // Arrange
    let resolveFirst: (value: TwinModelPort) => void = () => undefined;
    const firstModel = buildModel();

    vi.mocked(viewer.loadCadModel)
      .mockReturnValueOnce(new Promise((resolve) => (resolveFirst = resolve)))
      .mockResolvedValueOnce(model);
    const runtime = new TwinRuntime(options);

    // Act
    const first = runtime.load(SCENE);

    await vi.waitFor(() => expect(viewer.loadCadModel).toHaveBeenCalledTimes(1));
    const second = runtime.load({ models: [UTILITIES] });

    resolveFirst(firstModel);
    await Promise.all([first, second]);

    // Assert
    expect(viewer.removeModel).toHaveBeenCalledWith(firstModel);
    expect(viewer.fitToModels).toHaveBeenCalledTimes(1);
    expect(viewer.fitToModels).toHaveBeenCalledWith([model]);
  });

  it('turns a click on the model into a pick, and a click on nothing into a clear', async () => {
    const runtime = new TwinRuntime(options);

    await runtime.load(SCENE);

    vi.mocked(viewer.pick).mockResolvedValueOnce({
      revisionId: 10,
      treeIndex: 33,
      point: new Vector3(1, 2, 3),
    });
    await viewer.click(10, 20);
    expect(viewer.pick).toHaveBeenCalledWith(10, 20);
    expect(model.mapTreeIndexToNodeId).toHaveBeenCalledWith(33);
    expect(options.onPick).toHaveBeenLastCalledWith({
      revisionId: 10,
      nodeId: 9033,
      treeIndex: 33,
    });

    vi.mocked(viewer.pick).mockResolvedValueOnce(undefined);
    await viewer.click(0, 0);
    expect(options.onPick).toHaveBeenLastCalledWith(undefined);
  });

  it('highlights a selected node and flies to it when it was not clicked', async () => {
    const runtime = new TwinRuntime(options);

    await runtime.load(SCENE);

    await runtime.selectNode(SELECTION);

    expect(model.mapNodeIdToTreeIndex).toHaveBeenCalledWith(9044);
    expect(model.highlight).toHaveBeenLastCalledWith(44);
    expect(viewer.fitToBox).toHaveBeenCalledWith(NODE_BOX);
  });

  it('keeps the camera still when the user clicked the node', async () => {
    const runtime = new TwinRuntime(options);

    await runtime.load(SCENE);
    vi.mocked(viewer.pick).mockResolvedValueOnce({
      revisionId: 10,
      treeIndex: 44,
      point: new Vector3(3, 6, 3),
    });
    await viewer.click(5, 5);

    await runtime.selectNode(SELECTION);

    expect(model.highlight).toHaveBeenLastCalledWith(44);
    expect(viewer.fitToBox).not.toHaveBeenCalled();
  });

  it('keeps the camera still and pins the clicked point when the click fell inside the selected asset', async () => {
    // Arrange: the user clicks a part (tree index 50) inside an asset whose node spans 44 to 53
    const runtime = new TwinRuntime(options);
    const callout = document.createElement('div');

    runtime.setCallout(callout);
    await runtime.load(SCENE);
    vi.mocked(model.getSubtreeRange).mockResolvedValue({ from: 44, count: 10 });
    const clickedPoint = new Vector3(3.5, 2, 3.5);

    vi.mocked(viewer.pick).mockResolvedValueOnce({
      revisionId: 10,
      treeIndex: 50,
      point: clickedPoint,
    });
    vi.mocked(viewer.projectToScreen).mockReturnValue({ x: 0.5, y: 0.5 });
    await viewer.click(5, 5);

    // Act: the view model snaps the pick to the asset's node
    await runtime.selectNode(SELECTION);

    // Assert
    expect(viewer.fitToBox).not.toHaveBeenCalled();
    expect(viewer.projectToScreen).toHaveBeenLastCalledWith(clickedPoint);
  });

  it('clears the highlight with the selection', async () => {
    const runtime = new TwinRuntime(options);

    await runtime.load(SCENE);
    await runtime.selectNode(SELECTION);

    await runtime.selectNode(undefined);

    expect(model.highlight).toHaveBeenLastCalledWith(undefined);
  });

  it('pins the callout on the picked node and moves it with the camera', async () => {
    // Arrange
    const runtime = new TwinRuntime(options);
    const callout = document.createElement('div');

    runtime.setCallout(callout);
    await runtime.load(SCENE);
    vi.mocked(viewer.projectToScreen).mockReturnValue({ x: 0.5, y: 0.25 });

    // Act
    await runtime.selectNode(SELECTION);

    // Assert: the pin stands on top of the node's box, in viewer pixels
    expect(viewer.projectToScreen).toHaveBeenLastCalledWith(new Vector3(3, 6, 3));
    expect(options.placeCallout).toHaveBeenLastCalledWith(callout, { x: 400, y: 150 }, VIEWPORT);
    expect(callout.style.visibility).toBe('visible');
    vi.mocked(viewer.projectToScreen).mockReturnValue({ x: 0.25, y: 0.5 });
    viewer.moveCamera();
    expect(options.placeCallout).toHaveBeenLastCalledWith(callout, { x: 200, y: 300 }, VIEWPORT);
  });

  it('hides the callout when the picked node is off screen or nothing is picked', async () => {
    // Arrange
    const runtime = new TwinRuntime(options);
    const callout = document.createElement('div');

    runtime.setCallout(callout);
    await runtime.load(SCENE);
    await runtime.selectNode(SELECTION);

    // Act: projectToScreen gives nothing for a point outside the view
    viewer.moveCamera();

    // Assert
    expect(callout.style.visibility).toBe('hidden');
    vi.mocked(viewer.projectToScreen).mockReturnValue({ x: 0.5, y: 0.5 });
    await runtime.selectNode(undefined);
    expect(callout.style.visibility).toBe('hidden');
  });

  it('lights up the contextualized asset under the pointer and names it, like the monitor', async () => {
    // Arrange
    const runtime = new TwinRuntime(options);
    const label = document.createElement('div');

    runtime.setHoverLabel(label);
    runtime.setHoverResolver((revisionId, treeIndex) =>
      treeIndex === 50 ? { revisionId, from: 44, count: 10, label: '27-PA-001' } : undefined,
    );
    await runtime.load(SCENE);
    vi.mocked(viewer.pick).mockResolvedValue({
      revisionId: 10,
      treeIndex: 50,
      point: new Vector3(1, 2, 3),
    });
    vi.mocked(viewer.projectToScreen).mockReturnValue({ x: 0.5, y: 0.25 });

    // Act
    await viewer.hover(120, 80);

    // Assert
    expect(viewer.pick).toHaveBeenCalledWith(120, 80);
    expect(model.setHovered).toHaveBeenLastCalledWith({ from: 44, count: 10 });
    expect(viewer.setPointerCursor).toHaveBeenLastCalledWith(true);
    expect(label.textContent).toBe('27-PA-001');
    expect(label.style.visibility).toBe('visible');
    expect(label.style.transform).toBe('translate(400px, 150px)');
  });

  it('clears the hover when the pointer leaves or rests on a part outside every asset', async () => {
    // Arrange
    const runtime = new TwinRuntime(options);
    const label = document.createElement('div');

    runtime.setHoverLabel(label);
    runtime.setHoverResolver((revisionId, treeIndex) =>
      treeIndex === 50 ? { revisionId, from: 44, count: 10, label: 'Pump' } : undefined,
    );
    await runtime.load(SCENE);
    vi.mocked(viewer.projectToScreen).mockReturnValue({ x: 0.5, y: 0.5 });
    vi.mocked(viewer.pick).mockResolvedValue({
      revisionId: 10,
      treeIndex: 50,
      point: new Vector3(),
    });
    await viewer.hover(1, 1);

    // Act / Assert: an unmapped part
    vi.mocked(viewer.pick).mockResolvedValue({
      revisionId: 10,
      treeIndex: 7,
      point: new Vector3(),
    });
    await viewer.hover(2, 2);
    expect(model.setHovered).toHaveBeenLastCalledWith(undefined);
    expect(viewer.setPointerCursor).toHaveBeenLastCalledWith(false);
    expect(label.style.visibility).toBe('hidden');

    // Act / Assert: back on the asset, then off the viewer
    vi.mocked(viewer.pick).mockResolvedValue({
      revisionId: 10,
      treeIndex: 50,
      point: new Vector3(),
    });
    await viewer.hover(1, 1);
    await viewer.hover(undefined);
    expect(model.setHovered).toHaveBeenLastCalledWith(undefined);
    expect(label.style.visibility).toBe('hidden');
  });

  it('leaves the selected asset to its callout when it is hovered', async () => {
    // Arrange: the asset spanning 44–53 is selected
    const runtime = new TwinRuntime(options);
    const label = document.createElement('div');

    runtime.setHoverLabel(label);
    runtime.setHoverResolver(() => ({ revisionId: 10, from: 44, count: 10, label: 'Pump' }));
    vi.mocked(model.getSubtreeRange).mockResolvedValue({ from: 44, count: 10 });
    await runtime.load(SCENE);
    await runtime.selectNode(SELECTION);
    vi.mocked(viewer.pick).mockResolvedValue({
      revisionId: 10,
      treeIndex: 50,
      point: new Vector3(),
    });

    // Act
    await viewer.hover(1, 1);

    // Assert
    expect(model.setHovered).not.toHaveBeenCalledWith({ from: 44, count: 10 });
    expect(viewer.setPointerCursor).toHaveBeenLastCalledWith(true);
    expect(label.style.visibility).toBe('hidden');
  });

  it('ghosts the model while X-ray is on', async () => {
    const runtime = new TwinRuntime(options);

    await runtime.load(SCENE);

    runtime.setGhosted(true);
    expect(model.setGhosted).toHaveBeenLastCalledWith(true);

    runtime.setGhosted(false);
    expect(model.setGhosted).toHaveBeenLastCalledWith(false);
  });

  it('lays the callout out again every frame, as its card can change size', async () => {
    // Arrange
    const runtime = new TwinRuntime(options);
    const callout = document.createElement('div');

    runtime.setCallout(callout);
    await runtime.load(SCENE);
    vi.mocked(viewer.projectToScreen).mockReturnValue({ x: 0.5, y: 0.25 });
    await runtime.selectNode(SELECTION);
    vi.mocked(options.placeCallout).mockClear();
    const tick = vi.mocked(frames.request).mock.calls[0][0];

    // Act
    tick(1000);
    tick(2000);

    // Assert
    expect(options.placeCallout).toHaveBeenCalledTimes(2);
    expect(frames.request).toHaveBeenCalledTimes(3);
  });

  describe('criticality pins', () => {
    it('places each pin over the centre of its object, read once per pin in one batch', async () => {
      // Arrange
      const runtime = new TwinRuntime(options);
      const layer = buildPinLayer(['10:1', '10:2']);

      vi.mocked(viewer.projectToScreen).mockImplementation(projectAlongTheWidth);
      runtime.setCriticalityLayer(layer);
      await runtime.load(SCENE);

      // Act
      runtime.setCriticalityPins([buildPin(1), buildPin(2)]);
      await settle();
      runtime.setCriticalityPins([buildPin(1), buildPin(2)]);
      await settle();

      // Assert
      expect(model.getNodeBoxes).toHaveBeenCalledOnce();
      expect(model.getNodeBoxes).toHaveBeenCalledWith([1, 2]);
      expect(readPin(layer, '10:1').style.visibility).toBe('visible');
      expect(readPin(layer, '10:1').style.transform).toBe('translate(16px, 300px)');
      expect(readPin(layer, '10:2').style.transform).toBe('translate(32px, 300px)');
    });

    it('hides the pins whose object is behind the camera or outside the view', async () => {
      const runtime = new TwinRuntime(options);
      const layer = buildPinLayer(['10:1', '10:200']);

      vi.mocked(viewer.projectToScreen).mockImplementation((point) =>
        point.x > 100 ? { x: 2, y: 0.5 } : undefined,
      );
      runtime.setCriticalityLayer(layer);
      await runtime.load(SCENE);
      runtime.setCriticalityPins([buildPin(1), buildPin(200)]);
      await settle();

      expect(readPin(layer, '10:1').style.visibility).toBe('hidden');
      expect(readPin(layer, '10:200').style.visibility).toBe('hidden');
    });

    it('keeps the nearer pin when two labels would overlap', async () => {
      // Arrange
      const runtime = new TwinRuntime(options);
      const layer = buildPinLayer(['10:30', '10:31'], { width: 120, height: 40 });

      vi.mocked(viewer.projectToScreen).mockImplementation(projectAlongTheWidth);
      runtime.setCriticalityLayer(layer);
      await runtime.load(SCENE);

      // Act
      runtime.setCriticalityPins([buildPin(30), buildPin(31)]);
      await settle();

      // Assert
      expect(readPin(layer, '10:30').style.visibility).toBe('visible');
      expect(readPin(layer, '10:31').style.visibility).toBe('hidden');
    });

    it('moves the pins with the camera', async () => {
      const runtime = new TwinRuntime(options);
      const layer = buildPinLayer(['10:1']);

      vi.mocked(viewer.projectToScreen).mockImplementation(projectAlongTheWidth);
      runtime.setCriticalityLayer(layer);
      await runtime.load(SCENE);
      runtime.setCriticalityPins([buildPin(1)]);
      await settle();

      vi.mocked(viewer.projectToScreen).mockReturnValue({ x: 0.5, y: 0.25 });
      viewer.moveCamera();

      expect(readPin(layer, '10:1').style.transform).toBe('translate(400px, 150px)');
    });

    it('hides a pin that is no longer asked for', async () => {
      const runtime = new TwinRuntime(options);
      const layer = buildPinLayer(['10:1']);

      vi.mocked(viewer.projectToScreen).mockImplementation(projectAlongTheWidth);
      runtime.setCriticalityLayer(layer);
      await runtime.load(SCENE);
      runtime.setCriticalityPins([buildPin(1)]);
      await settle();

      runtime.setCriticalityPins([]);

      expect(readPin(layer, '10:1').style.visibility).toBe('hidden');
    });

    it('shows no pin whose object box cannot be read, and does not read it again', async () => {
      const runtime = new TwinRuntime(options);
      const layer = buildPinLayer(['10:1']);

      vi.mocked(model.getNodeBoxes).mockRejectedValue(new Error('404 Not Found'));
      vi.mocked(viewer.projectToScreen).mockImplementation(projectAlongTheWidth);
      runtime.setCriticalityLayer(layer);
      await runtime.load(SCENE);
      runtime.setCriticalityPins([buildPin(1)]);
      await settle();
      runtime.setCriticalityPins([buildPin(1)]);
      await settle();

      expect(readPin(layer, '10:1').style.visibility).toBe('hidden');
      expect(model.getNodeBoxes).toHaveBeenCalledOnce();
    });

    it('waits for the model before reading the boxes of the pins', async () => {
      const runtime = new TwinRuntime(options);
      const layer = buildPinLayer(['10:1']);

      vi.mocked(viewer.projectToScreen).mockImplementation(projectAlongTheWidth);
      runtime.setCriticalityLayer(layer);
      runtime.setCriticalityPins([buildPin(1)]);
      await settle();

      expect(model.getNodeBoxes).not.toHaveBeenCalled();

      await runtime.load(SCENE);
      await settle();

      expect(model.getNodeBoxes).toHaveBeenCalledWith([1]);
      expect(readPin(layer, '10:1').style.visibility).toBe('visible');
    });

    it('lays the pins out again on a frame only when the view changed', async () => {
      // Arrange
      const runtime = new TwinRuntime(options);
      const layer = buildPinLayer(['10:1']);

      vi.mocked(viewer.projectToScreen).mockImplementation(projectAlongTheWidth);
      runtime.setCriticalityLayer(layer);
      await runtime.load(SCENE);
      runtime.setCriticalityPins([buildPin(1)]);
      await settle();
      const tick = vi.mocked(frames.request).mock.calls[0][0];

      vi.mocked(viewer.projectToScreen).mockClear();

      // Act
      tick(16);
      const projectedOnQuietFrame = vi.mocked(viewer.projectToScreen).mock.calls.length;

      vi.mocked(viewer.viewportSize).mockReturnValue({ width: 400, height: 300 });
      tick(32);

      // Assert
      expect(projectedOnQuietFrame).toBe(0);
      expect(readPin(layer, '10:1').style.transform).toBe('translate(8px, 150px)');
    });
  });

  it('repaints the background when the theme changes', () => {
    const runtime = new TwinRuntime(options);

    runtime.setBackground(new Color(0xffffff));

    expect(viewer.setBackground).toHaveBeenLastCalledWith(new Color(0xffffff));
  });

  it('stops laying out, unsubscribes and disposes the viewer', async () => {
    const runtime = new TwinRuntime(options);

    await runtime.load(SCENE);

    runtime.dispose();

    expect(frames.cancel).toHaveBeenCalledWith(7);
    expect(viewer.unsubscribeClick).toHaveBeenCalled();
    expect(viewer.removeModel).toHaveBeenCalledWith(model);
    expect(viewer.dispose).toHaveBeenCalled();
  });
});

type FakeViewer = TwinViewerPort & {
  click: (offsetX: number, offsetY: number) => Promise<void>;
  hover: (offsetX?: number, offsetY?: number) => Promise<void>;
  moveCamera: () => void;
  unsubscribeClick: () => void;
};

const buildModel = (revisionId = 10): TwinModelPort => ({
  revisionId,
  mapTreeIndexToNodeId: vi.fn((treeIndex: number) => Promise.resolve(9000 + treeIndex)),
  mapNodeIdToTreeIndex: vi.fn((nodeId: number) => Promise.resolve(nodeId - 9000)),
  getNodeBox: vi.fn(() => Promise.resolve(NODE_BOX)),
  getNodeBoxes: vi.fn((nodeIds: number[]) =>
    Promise.resolve(
      nodeIds.map(
        (nodeId) => new Box3(new Vector3(nodeId * 2 - 1, 0, 0), new Vector3(nodeId * 2 + 1, 2, 2)),
      ),
    ),
  ),
  getSubtreeRange: vi.fn((treeIndex: number) => Promise.resolve({ from: treeIndex, count: 1 })),
  setHovered: vi.fn(),
  highlight: vi.fn(() => Promise.resolve()),
  setGhosted: vi.fn(),
});

const buildViewer = (model: TwinModelPort): FakeViewer => {
  let clickHandler: (offsetX: number, offsetY: number) => void = () => undefined;
  let cameraHandler: () => void = () => undefined;
  let moveHandler: (position: { offsetX: number; offsetY: number } | undefined) => void = () =>
    undefined;
  const unsubscribeClick = vi.fn();
  const viewer: FakeViewer = {
    determineModelKind: vi.fn(() => Promise.resolve(TwinModelKind.CAD)),
    loadCadModel: vi.fn(() => Promise.resolve(model)),
    removeModel: vi.fn(),
    onClick: vi.fn((handler: (offsetX: number, offsetY: number) => void) => {
      clickHandler = handler;

      return unsubscribeClick;
    }),
    pick: vi.fn(() => Promise.resolve(undefined)),
    fitToModels: vi.fn(),
    setCamera: vi.fn(),
    fitToBox: vi.fn(),
    setBackground: vi.fn(),
    onCameraChange: vi.fn((handler: () => void) => {
      cameraHandler = handler;

      return vi.fn();
    }),
    projectToScreen: vi.fn(() => undefined),
    getModelsBox: vi.fn(() => MODEL_BOX),
    getCameraPosition: vi.fn(() => new Vector3(50, 50, 50)),
    onPointerMove: vi.fn(
      (handler: (position: { offsetX: number; offsetY: number } | undefined) => void) => {
        moveHandler = handler;

        return vi.fn();
      },
    ),
    setPointerCursor: vi.fn(),
    viewportSize: vi.fn(() => VIEWPORT),
    dispose: vi.fn(),
    unsubscribeClick,
    moveCamera: () => cameraHandler(),
    hover: async (offsetX?: number, offsetY?: number) => {
      moveHandler(
        offsetX === undefined || offsetY === undefined ? undefined : { offsetX, offsetY },
      );
      await new Promise((resolve) => setTimeout(resolve, 0));
      await new Promise((resolve) => setTimeout(resolve, 0));
    },
    click: async (offsetX: number, offsetY: number) => {
      clickHandler(offsetX, offsetY);
      await vi.waitFor(() => expect(viewer.pick).toHaveBeenCalledWith(offsetX, offsetY));
      await new Promise((resolve) => setTimeout(resolve, 0));
    },
  };

  return viewer;
};

function spreadOverHalfTheScreen(point: Vector3): { x: number; y: number } {
  return { x: point.x / 20, y: point.y / 20 };
}

function projectAlongTheWidth(point: Vector3): { x: number; y: number } {
  return { x: point.x / 100, y: 0.5 };
}

function buildPin(nodeId: number) {
  return { key: `10:${nodeId}`, revisionId: 10, nodeId };
}

function buildPinLayer(keys: string[], size?: { width: number; height: number }): HTMLElement {
  const layer = document.createElement('div');

  for (const key of keys) {
    const pin = document.createElement('button');

    pin.setAttribute('data-criticality-pin', key);

    if (size) {
      Object.defineProperty(pin, 'offsetWidth', { value: size.width });
      Object.defineProperty(pin, 'offsetHeight', { value: size.height });
    }

    layer.append(pin);
  }

  return layer;
}

function readPin(layer: HTMLElement, key: string): HTMLElement {
  const pin = layer.querySelector<HTMLElement>(`[data-criticality-pin="${key}"]`);

  if (!pin) throw new Error(`No pin ${key}`);

  return pin;
}

async function settle(): Promise<void> {
  await new Promise((resolve) => setTimeout(resolve, 0));
  await new Promise((resolve) => setTimeout(resolve, 0));
}

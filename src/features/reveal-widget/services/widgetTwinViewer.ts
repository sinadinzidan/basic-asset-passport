import {
  CDF_TO_VIEWER_TRANSFORMATION,
  DefaultNodeAppearance,
  NodeOutlineColor,
  NumericRange,
  TreeIndexNodeCollection,
  type CogniteCadModel,
  type CogniteModel,
  type DataSourceType,
  type NodeAppearance,
} from '@cognite/reveal';
import type { Reveal3DResourceHandle } from '@cognite/reveal-widget';
import { Box3, Color, type Vector3 } from 'three';

import { TWIN } from '../../../constants/threeD';
import { TwinModelKind } from '../../../enums/twinModelKind';
import { readAlignedBoxes } from '../../../lib/twin/readAlignedBoxes';
import { buildModelMatrix, toViewerCamera } from '../../../lib/twin/sceneTransform';
import type { TwinScene, TwinSceneCamera, TwinSceneModel } from '../../../types/scene';
import type { TwinModelReference } from '../../../types/twin';
import type {
  ScreenPoint,
  ScreenSize,
  TreeIndexRange,
  TwinModelPort,
  TwinViewerPort,
  ViewerOffset,
  ViewerPick,
} from '../../../types/twinViewer';
import {
  CLICK_MOVE_TOLERANCE_PIXELS,
  SCENE_MODEL_POLL_INTERVAL_MS,
  SCENE_MODEL_WAIT_TIMEOUT_MS,
} from '../constants/revealWidget';
import { isClickGesture } from '../lib/isClickGesture';
import { isModelInScene } from '../lib/isModelInScene';
import { formatMissingWidgetModelMessage } from '../lib/revealWidgetMessage';
import type { MountedWidgetViewer, WidgetRevealViewer } from '../types/revealWidget';

import type { WidgetControllerSession } from './widgetControllerSession';

export type WidgetTwinViewerOptions = {
  mounted: MountedWidgetViewer;
  session: WidgetControllerSession;
  getScene: () => TwinScene | undefined;
  delay: (milliseconds: number) => Promise<void>;
};

type LoadedResource = { handle: Reveal3DResourceHandle; sceneKey?: string };

const CAMERA_CHANGE_EVENT = 'cameraChange';
const POINTER_DOWN_EVENT = 'pointerdown';
const POINTER_UP_EVENT = 'pointerup';
const POINTER_MOVE_EVENT = 'pointermove';
const POINTER_LEAVE_EVENT = 'pointerleave';
const POINTER_CURSOR = 'pointer';
const MAX_MODEL_POLLS = Math.ceil(SCENE_MODEL_WAIT_TIMEOUT_MS / SCENE_MODEL_POLL_INTERVAL_MS);
const shouldSkipStrayGeometry = true;

const HOVER_APPEARANCE: NodeAppearance = {
  color: new Color(TWIN.HOVER_TINT),
  outlineColor: NodeOutlineColor.Cyan,
};

class WidgetTwinModel implements TwinModelPort {
  private highlighted?: TreeIndexNodeCollection;
  private highlightToken = 0;
  private hovered?: TreeIndexNodeCollection;

  constructor(
    readonly cadModel: CogniteCadModel,
    readonly resource: LoadedResource,
  ) {}

  get revisionId(): number {
    return this.cadModel.revisionId;
  }

  mapTreeIndexToNodeId(treeIndex: number): Promise<number> {
    return this.cadModel.mapTreeIndexToNodeId(treeIndex);
  }

  mapNodeIdToTreeIndex(nodeId: number): Promise<number> {
    return this.cadModel.mapNodeIdToTreeIndex(nodeId);
  }

  getNodeBox(treeIndex: number): Promise<Box3> {
    return this.cadModel.getBoundingBoxByTreeIndex(treeIndex);
  }

  getNodeBoxes(nodeIds: number[]): Promise<Box3[]> {
    return readAlignedBoxes(nodeIds, (ids) => this.cadModel.getBoundingBoxesByNodeIds(ids));
  }

  async getSubtreeRange(treeIndex: number): Promise<TreeIndexRange> {
    const range = await this.cadModel.getSubtreeTreeIndices(treeIndex);

    return { from: range.from, count: range.count };
  }

  async highlight(treeIndex: number | undefined): Promise<void> {
    this.highlightToken += 1;
    const token = this.highlightToken;

    if (this.highlighted) {
      this.cadModel.unassignStyledNodeCollection(this.highlighted);
      this.highlighted = undefined;
    }

    if (treeIndex === undefined) return;

    const subtree = await this.cadModel.getSubtreeTreeIndices(treeIndex);

    if (token !== this.highlightToken) return;

    this.highlighted = new TreeIndexNodeCollection(subtree);
    this.cadModel.assignStyledNodeCollection(this.highlighted, DefaultNodeAppearance.Highlighted);
  }

  setHovered(range: TreeIndexRange | undefined): void {
    if (this.hovered) {
      this.cadModel.unassignStyledNodeCollection(this.hovered);
      this.hovered = undefined;
    }

    if (!range) return;

    this.hovered = new TreeIndexNodeCollection(new NumericRange(range.from, range.count));
    this.cadModel.assignStyledNodeCollection(this.hovered, HOVER_APPEARANCE);
  }

  setGhosted(isGhosted: boolean): void {
    this.cadModel.setDefaultNodeAppearance(
      isGhosted ? DefaultNodeAppearance.Ghosted : DefaultNodeAppearance.Default,
    );
  }
}

class WidgetTwinViewer implements TwinViewerPort {
  private readonly viewer: WidgetRevealViewer;
  private readonly container: HTMLElement;
  private readonly sceneLoads = new Map<string, Promise<Reveal3DResourceHandle>>();

  constructor(private readonly options: WidgetTwinViewerOptions) {
    this.viewer = options.mounted.viewer;
    this.container = options.mounted.host;
  }

  async determineModelKind({ modelId, revisionId }: TwinModelReference): Promise<TwinModelKind> {
    const type = await this.viewer.determineModelType(modelId, revisionId);

    return type === TWIN.REVEAL_CAD_MODEL_TYPE ? TwinModelKind.CAD : TwinModelKind.UNSUPPORTED;
  }

  async loadCadModel(model: TwinSceneModel): Promise<TwinModelPort> {
    const resource = await this.loadResource(model);
    const cadModel = await this.waitForCadModel(model.revisionId);

    if (resource.sceneKey === undefined) {
      cadModel.setModelTransformation(
        buildModelMatrix(model.transform, CDF_TO_VIEWER_TRANSFORMATION),
      );
    }

    return new WidgetTwinModel(cadModel, resource);
  }

  removeModel(model: TwinModelPort): void {
    if (!(model instanceof WidgetTwinModel)) return;

    const { handle, sceneKey } = model.resource;

    if (sceneKey !== undefined) this.sceneLoads.delete(sceneKey);

    this.options.session.release(handle);
  }

  onClick(handler: (offsetX: number, offsetY: number) => void): () => void {
    let pressedAt: ScreenPoint | undefined;

    const handleDown = (event: PointerEvent) => {
      pressedAt = { x: event.clientX, y: event.clientY };
    };

    const handleUp = (event: PointerEvent) => {
      const releasedAt = { x: event.clientX, y: event.clientY };

      const isClick =
        pressedAt !== undefined &&
        isClickGesture(pressedAt, releasedAt, CLICK_MOVE_TOLERANCE_PIXELS);

      pressedAt = undefined;

      if (!isClick) return;

      const offset = this.toOffset(event);

      handler(offset.offsetX, offset.offsetY);
    };

    this.container.addEventListener(POINTER_DOWN_EVENT, handleDown);
    this.container.addEventListener(POINTER_UP_EVENT, handleUp);

    return () => {
      this.container.removeEventListener(POINTER_DOWN_EVENT, handleDown);
      this.container.removeEventListener(POINTER_UP_EVENT, handleUp);
    };
  }

  async pick(offsetX: number, offsetY: number): Promise<ViewerPick | undefined> {
    const hit = await this.viewer.getIntersectionFromPixel(offsetX, offsetY);

    return hit && 'treeIndex' in hit
      ? { revisionId: hit.model.revisionId, treeIndex: hit.treeIndex, point: hit.point }
      : undefined;
  }

  fitToModels(models: TwinModelPort[]): void {
    this.viewer.fitCameraToModels(
      models.flatMap((model) => (model instanceof WidgetTwinModel ? [model.cadModel] : [])),
      TWIN.FOCUS_DURATION_MILLISECONDS,
      shouldSkipStrayGeometry,
    );
  }

  getModelsBox(models: TwinModelPort[]): Box3 {
    return models.reduce(
      (box, model) =>
        model instanceof WidgetTwinModel
          ? box.union(model.cadModel.getModelBoundingBox(undefined, shouldSkipStrayGeometry))
          : box,
      new Box3(),
    );
  }

  getCameraPosition(): Vector3 {
    return this.options.mounted.controller.cameraController.getCameraState().position;
  }

  setCamera(camera: TwinSceneCamera): void {
    this.options.mounted.controller.cameraController.setCameraState(
      toViewerCamera(camera, CDF_TO_VIEWER_TRANSFORMATION),
    );
  }

  fitToBox(box: Box3): void {
    this.viewer.fitCameraToBoundingBox(
      box,
      TWIN.FOCUS_DURATION_MILLISECONDS,
      TWIN.FOCUS_RADIUS_FACTOR,
    );
  }

  setBackground(color: Color): void {
    this.viewer.setBackgroundColor({ color, alpha: 1 });
  }

  onPointerMove(handler: (position: ViewerOffset | undefined) => void): () => void {
    const handleMove = (event: PointerEvent) => {
      if (event.buttons !== 0) return;

      handler(this.toOffset(event));
    };

    const handleLeave = () => handler(undefined);

    this.container.addEventListener(POINTER_MOVE_EVENT, handleMove);
    this.container.addEventListener(POINTER_LEAVE_EVENT, handleLeave);

    return () => {
      this.container.removeEventListener(POINTER_MOVE_EVENT, handleMove);
      this.container.removeEventListener(POINTER_LEAVE_EVENT, handleLeave);
    };
  }

  setPointerCursor(isPointer: boolean): void {
    this.container.style.cursor = isPointer ? POINTER_CURSOR : '';
  }

  onCameraChange(handler: () => void): () => void {
    const listener = () => handler();

    this.viewer.on(CAMERA_CHANGE_EVENT, listener);

    return () => this.viewer.off(CAMERA_CHANGE_EVENT, listener);
  }

  projectToScreen(point: Vector3): ScreenPoint | undefined {
    const screen = this.viewer.worldToScreen(point, true);

    return screen ? { x: screen.x, y: screen.y } : undefined;
  }

  viewportSize(): ScreenSize {
    return { width: this.container.clientWidth, height: this.container.clientHeight };
  }

  dispose(): void {
    this.sceneLoads.clear();
    this.options.session.dispose();
    this.options.mounted.unmount();
  }

  private async loadResource(model: TwinSceneModel): Promise<LoadedResource> {
    const scene = this.options.getScene();

    if (isModelInScene(scene, model.revisionId)) {
      return { handle: await this.loadScene(scene), sceneKey: scene.key };
    }

    return { handle: await this.options.session.addCadModel(model) };
  }

  private loadScene(scene: TwinScene): Promise<Reveal3DResourceHandle> {
    const pending = this.sceneLoads.get(scene.key);

    if (pending) return pending;

    const load = this.options.session.addScene(scene.instanceId);

    this.sceneLoads.set(scene.key, load);
    load.catch(() => this.sceneLoads.delete(scene.key));

    return load;
  }

  private async waitForCadModel(revisionId: number): Promise<CogniteCadModel> {
    for (let poll = 0; poll <= MAX_MODEL_POLLS; poll += 1) {
      const cadModel = this.findCadModel(revisionId);

      if (cadModel) return cadModel;

      await this.options.delay(SCENE_MODEL_POLL_INTERVAL_MS);
    }

    throw new Error(formatMissingWidgetModelMessage(revisionId));
  }

  private findCadModel(revisionId: number): CogniteCadModel | undefined {
    return this.viewer.models.filter(isCadModel).find((model) => model.revisionId === revisionId);
  }

  private toOffset(event: PointerEvent): ViewerOffset {
    const bounds = this.container.getBoundingClientRect();

    return { offsetX: event.clientX - bounds.left, offsetY: event.clientY - bounds.top };
  }
}

function isCadModel(model: CogniteModel<DataSourceType>): model is CogniteCadModel {
  return model.type === TWIN.REVEAL_CAD_MODEL_TYPE;
}

export function createWidgetTwinViewer(options: WidgetTwinViewerOptions): TwinViewerPort {
  return new WidgetTwinViewer(options);
}

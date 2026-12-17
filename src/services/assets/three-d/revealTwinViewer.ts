import {
  CDF_TO_VIEWER_TRANSFORMATION,
  Cognite3DViewer,
  DefaultNodeAppearance,
  NodeOutlineColor,
  NumericRange,
  TreeIndexNodeCollection,
  type NodeAppearance,
  type CogniteCadModel,
  type PointerEventData,
} from '@cognite/reveal';
import type { CogniteClient } from '@cognite/sdk';
import { Box3, Color, type Vector3 } from 'three';

import { LOADING_INDICATOR_OPACITY, TWIN } from '../../../constants/threeD';
import { TwinModelKind } from '../../../enums/twinModelKind';
import { readAlignedBoxes } from '../../../lib/twin/readAlignedBoxes';
import { buildModelMatrix, toViewerCamera } from '../../../lib/twin/sceneTransform';
import type { TwinSceneCamera, TwinSceneModel } from '../../../types/scene';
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

class RevealTwinModel implements TwinModelPort {
  readonly cadModel: CogniteCadModel;
  private highlighted?: TreeIndexNodeCollection;
  private highlightToken = 0;
  private hovered?: TreeIndexNodeCollection;

  constructor(cadModel: CogniteCadModel) {
    this.cadModel = cadModel;
  }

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

    if (treeIndex === undefined) {
      return;
    }

    const subtree = await this.cadModel.getSubtreeTreeIndices(treeIndex);

    if (token !== this.highlightToken) {
      return;
    }

    this.highlighted = new TreeIndexNodeCollection(subtree);
    this.cadModel.assignStyledNodeCollection(this.highlighted, DefaultNodeAppearance.Highlighted);
  }

  setHovered(range: TreeIndexRange | undefined): void {
    if (this.hovered) {
      this.cadModel.unassignStyledNodeCollection(this.hovered);
      this.hovered = undefined;
    }

    if (!range) {
      return;
    }

    this.hovered = new TreeIndexNodeCollection(new NumericRange(range.from, range.count));
    this.cadModel.assignStyledNodeCollection(this.hovered, HOVER_APPEARANCE);
  }

  setGhosted(isGhosted: boolean): void {
    this.cadModel.setDefaultNodeAppearance(
      isGhosted ? DefaultNodeAppearance.Ghosted : DefaultNodeAppearance.Default,
    );
  }
}

const shouldSkipStrayGeometry = true;
const CLICK_EVENT = 'click';
const CAMERA_CHANGE_EVENT = 'cameraChange';
const POINTER_MOVE_EVENT = 'pointermove';
const POINTER_LEAVE_EVENT = 'pointerleave';
const POINTER_CURSOR = 'pointer';

const HOVER_APPEARANCE: NodeAppearance = {
  color: new Color(TWIN.HOVER_TINT),
  outlineColor: NodeOutlineColor.Cyan,
};

class RevealTwinViewer implements TwinViewerPort {
  private readonly viewer: Cognite3DViewer;

  constructor(
    sdk: CogniteClient,
    private readonly container: HTMLElement,
  ) {
    this.viewer = new Cognite3DViewer({
      sdk,
      domElement: container,
      antiAliasingHint: 'msaa4+fxaa',
      ssaoQualityHint: 'medium',
      useFlexibleCameraManager: true,
      logMetrics: false,
      loadingIndicatorStyle: { placement: 'topRight', opacity: LOADING_INDICATOR_OPACITY },
    });
  }

  async determineModelKind({ modelId, revisionId }: TwinModelReference): Promise<TwinModelKind> {
    const type = await this.viewer.determineModelType(modelId, revisionId);

    return type === TWIN.REVEAL_CAD_MODEL_TYPE ? TwinModelKind.CAD : TwinModelKind.UNSUPPORTED;
  }

  async loadCadModel({ modelId, revisionId, transform }: TwinSceneModel): Promise<TwinModelPort> {
    const cadModel = await this.viewer.addCadModel({ modelId, revisionId });

    cadModel.setModelTransformation(buildModelMatrix(transform, CDF_TO_VIEWER_TRANSFORMATION));

    return new RevealTwinModel(cadModel);
  }

  removeModel(model: TwinModelPort): void {
    if (model instanceof RevealTwinModel) {
      this.viewer.removeModel(model.cadModel);
    }
  }

  onClick(handler: (offsetX: number, offsetY: number) => void): () => void {
    const listener = (event: PointerEventData) => handler(event.offsetX, event.offsetY);

    this.viewer.on(CLICK_EVENT, listener);

    return () => this.viewer.off(CLICK_EVENT, listener);
  }

  async pick(offsetX: number, offsetY: number): Promise<ViewerPick | undefined> {
    const hit = await this.viewer.getIntersectionFromPixel(offsetX, offsetY);

    return hit && 'treeIndex' in hit
      ? { revisionId: hit.model.revisionId, treeIndex: hit.treeIndex, point: hit.point }
      : undefined;
  }

  fitToModels(models: TwinModelPort[]): void {
    this.viewer.fitCameraToModels(
      models.flatMap((model) => (model instanceof RevealTwinModel ? [model.cadModel] : [])),
      TWIN.FOCUS_DURATION_MILLISECONDS,
      shouldSkipStrayGeometry,
    );
  }

  getModelsBox(models: TwinModelPort[]): Box3 {
    return models.reduce(
      (box, model) =>
        model instanceof RevealTwinModel
          ? box.union(model.cadModel.getModelBoundingBox(undefined, shouldSkipStrayGeometry))
          : box,
      new Box3(),
    );
  }

  getCameraPosition(): Vector3 {
    return this.viewer.cameraManager.getCameraState().position;
  }

  setCamera(camera: TwinSceneCamera): void {
    this.viewer.cameraManager.setCameraState(toViewerCamera(camera, CDF_TO_VIEWER_TRANSFORMATION));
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
      if (event.buttons !== 0) {
        return;
      }

      const bounds = this.container.getBoundingClientRect();

      handler({ offsetX: event.clientX - bounds.left, offsetY: event.clientY - bounds.top });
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
    this.viewer.dispose();
  }
}

export const createRevealTwinViewer = (
  ...parameters: ConstructorParameters<typeof RevealTwinViewer>
): TwinViewerPort => new RevealTwinViewer(...parameters);

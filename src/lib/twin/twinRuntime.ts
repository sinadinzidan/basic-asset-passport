import type { Box3, Color, Vector3 } from 'three';

import { TwinLoadPhase } from '../../enums/twinLoadPhase';
import { TwinModelKind } from '../../enums/twinModelKind';
import type { TwinNodeSelection, TwinSceneCamera, TwinSceneContent } from '../../types/scene';
import type { TwinHoverTarget, TwinPick } from '../../types/twin';
import type {
  CalloutPlacer,
  FrameScheduler,
  HoverResolver,
  TreeIndexRange,
  TwinModelPort,
  TwinViewerPort,
  ViewerOffset,
} from '../../types/twinViewer';

import { isBoxFramed } from './isBoxFramed';
import { topCenter } from './topCenter';

export type TwinRuntimeOptions = {
  viewer: TwinViewerPort;
  frames: FrameScheduler;
  background: Color;
  onPick: (pick: TwinPick | undefined) => void;
  onPhase: (phase: TwinLoadPhase, error?: Error) => void;
  placeCallout: CalloutPlacer;
};

const VISIBLE = 'visible';
const FULFILLED = 'fulfilled';
const REJECTED = 'rejected';
const NO_MODEL_LOADED = 'No model of the scene could be loaded.';
const HIDDEN = 'hidden';
const FOCUS_SETTLE_FRAMES = 2;

const toError = (error: unknown): Error =>
  error instanceof Error ? error : new Error(String(error));

export class TwinRuntime {
  private readonly viewer: TwinViewerPort;
  private readonly frames: FrameScheduler;
  private readonly onPick: (pick: TwinPick | undefined) => void;
  private readonly onPhase: (phase: TwinLoadPhase, error?: Error) => void;
  private readonly unsubscribeClick: () => void;
  private readonly unsubscribeCamera: () => void;
  private readonly unsubscribePointer: () => void;
  private hoverResolver?: HoverResolver;
  private hoverLabel?: HTMLElement;
  private hovered?: TwinHoverTarget;
  private hoverPoint?: Vector3;
  private hoverRequest?: ViewerOffset;
  private isHoverPicking = false;
  private hoverToken = 0;
  private selectedRange?: TreeIndexRange & { revisionId: number };
  private readonly placeCallout: CalloutPlacer;
  private callout?: HTMLElement;
  private pickPoint?: Vector3;
  private models = new Map<number, TwinModelPort>();
  private camera?: TwinSceneCamera;
  private isGhosted = false;
  private selection?: TwinNodeSelection;
  private selectedBox?: Box3;
  private clickedPoint?: { revisionId: number; treeIndex: number; point: Vector3 };
  private selectionPoint?: Vector3;
  private loadToken = 0;
  private selectToken = 0;
  private frameHandle?: number;
  private isFocusPending = false;
  private sizedFrames = 0;
  private isDisposed = false;

  constructor(options: TwinRuntimeOptions) {
    this.viewer = options.viewer;
    this.frames = options.frames;
    this.onPick = options.onPick;
    this.onPhase = options.onPhase;
    this.placeCallout = options.placeCallout;
    this.viewer.setBackground(options.background);

    this.unsubscribeClick = this.viewer.onClick((offsetX, offsetY) => {
      void this.handleClick(offsetX, offsetY);
    });

    this.unsubscribeCamera = this.viewer.onCameraChange(() => this.positionOverlays());

    this.unsubscribePointer = this.viewer.onPointerMove((position) =>
      this.handlePointerMove(position),
    );
  }

  setHoverResolver(resolver: HoverResolver | undefined): void {
    this.hoverResolver = resolver;
  }

  setHoverLabel(element: HTMLElement | undefined): void {
    this.hoverLabel = element;
    this.positionHoverLabel();
  }

  setCallout(element: HTMLElement | undefined): void {
    this.callout = element;
    this.positionCallout();
  }

  async load(scene: TwinSceneContent): Promise<void> {
    this.loadToken += 1;
    const token = this.loadToken;

    this.unloadModels();
    this.onPhase(TwinLoadPhase.LOADING);

    try {
      const kinds = await Promise.all(
        scene.models.map((model) => this.viewer.determineModelKind(model)),
      );

      if (this.isStale(token)) {
        return;
      }

      const cadModels = scene.models.filter((_model, index) => kinds[index] === TwinModelKind.CAD);

      if (cadModels.length === 0) {
        this.onPhase(TwinLoadPhase.UNSUPPORTED);

        return;
      }

      const results = await Promise.allSettled(
        cadModels.map((model) => this.viewer.loadCadModel(model)),
      );

      const loaded = results.flatMap((result) =>
        result.status === FULFILLED ? [result.value] : [],
      );

      if (this.isStale(token)) {
        loaded.forEach((model) => this.viewer.removeModel(model));

        return;
      }

      if (loaded.length === 0) {
        const failure = results.find((result) => result.status === REJECTED);

        throw failure?.status === REJECTED ? failure.reason : new Error(NO_MODEL_LOADED);
      }

      this.models = new Map(loaded.map((model) => [model.revisionId, model]));
      this.camera = scene.camera;
      loaded.forEach((model) => model.setGhosted(this.isGhosted));
      this.focusModel();
      this.isFocusPending = true;
      this.sizedFrames = 0;
      this.startFrameLoop();
      this.onPhase(TwinLoadPhase.READY);
      await this.applySelection();
    } catch (error) {
      if (!this.isStale(token)) {
        this.onPhase(TwinLoadPhase.FAILED, toError(error));
      }
    }
  }

  setGhosted(isGhosted: boolean): void {
    this.isGhosted = isGhosted;
    this.models.forEach((model) => model.setGhosted(isGhosted));
  }

  setBackground(background: Color): void {
    this.viewer.setBackground(background);
  }

  async selectNode(selection: TwinNodeSelection | undefined): Promise<void> {
    this.selection = selection;
    await this.applySelection();
  }

  focusModel(): void {
    const models = [...this.models.values()];

    if (this.sizedFrames < FOCUS_SETTLE_FRAMES && !this.hasViewportSize()) {
      this.isFocusPending = true;

      return;
    }

    this.isFocusPending = false;

    if (this.camera) {
      this.viewer.setCamera(this.camera);

      if (this.isFramed(models)) {
        return;
      }
    }

    if (models.length > 0) {
      this.viewer.fitToModels(models);
    }
  }

  private isFramed(models: TwinModelPort[]): boolean {
    return isBoxFramed(this.viewer.getModelsBox(models), this.viewer.getCameraPosition(), (point) =>
      this.viewer.projectToScreen(point),
    );
  }

  focusSelection(): void {
    if (this.selectedBox) {
      this.viewer.fitToBox(this.selectedBox);
    }
  }

  dispose(): void {
    this.isDisposed = true;

    if (this.frameHandle !== undefined) {
      this.frames.cancel(this.frameHandle);
      this.frameHandle = undefined;
    }

    this.unsubscribeClick();
    this.unsubscribeCamera();
    this.unsubscribePointer();
    this.callout = undefined;
    this.hoverLabel = undefined;
    this.unloadModels();
    this.viewer.dispose();
  }

  private isStale(token: number): boolean {
    return this.isDisposed || token !== this.loadToken;
  }

  private async handleClick(offsetX: number, offsetY: number): Promise<void> {
    if (this.models.size === 0) {
      return;
    }

    const hit = await this.viewer.pick(offsetX, offsetY);

    if (!hit) {
      this.clickedPoint = undefined;
      this.onPick(undefined);

      return;
    }

    const model = this.models.get(hit.revisionId);

    if (!model) {
      return;
    }

    const nodeId = await model.mapTreeIndexToNodeId(hit.treeIndex);

    if (model !== this.models.get(hit.revisionId)) {
      return;
    }

    this.clickedPoint = hit;
    this.onPick({ revisionId: hit.revisionId, nodeId, treeIndex: hit.treeIndex });
  }

  private async applySelection(): Promise<void> {
    this.selectToken += 1;
    const token = this.selectToken;
    const selection = this.selection;
    const model = selection ? this.models.get(selection.revisionId) : undefined;

    for (const other of this.models.values()) {
      if (other !== model) {
        void other.highlight(undefined);
      }
    }

    if (!selection || !model) {
      this.clearSelection();

      return;
    }

    try {
      const treeIndex = await model.mapNodeIdToTreeIndex(selection.nodeId);

      const [box, subtree] = await Promise.all([
        model.getNodeBox(treeIndex),
        model.getSubtreeRange(treeIndex),
      ]);

      if (token !== this.selectToken || model !== this.models.get(selection.revisionId)) {
        return;
      }

      const clicked = this.clickedPoint;

      const isClickedInside =
        clicked !== undefined &&
        clicked.revisionId === selection.revisionId &&
        clicked.treeIndex >= subtree.from &&
        clicked.treeIndex < subtree.from + subtree.count;

      this.selectedBox = box;
      this.selectedRange = { revisionId: selection.revisionId, ...subtree };
      this.selectionPoint = isClickedInside ? clicked.point : topCenter(box);
      this.showSelection();

      if (!isClickedInside && this.hasViewportSize()) {
        this.viewer.fitToBox(box);
      } else if (!isClickedInside) {
        this.isFocusPending = true;
      }

      await model.highlight(treeIndex);
    } catch {
      if (token === this.selectToken) {
        this.clearSelection();
      }
    }
  }

  private clearSelection(): void {
    this.selectedBox = undefined;
    this.selectedRange = undefined;
    this.selectionPoint = undefined;
    this.showSelection();
  }

  private showSelection(): void {
    const hasSelection = this.selection !== undefined && this.selectedBox !== undefined;

    this.pickPoint = hasSelection ? this.selectionPoint : undefined;
    this.applyHover(this.hovered, this.hoverPoint);
    this.positionOverlays();
  }

  private unloadModels(): void {
    this.models.forEach((model) => this.viewer.removeModel(model));
    this.models = new Map();
    this.camera = undefined;

    this.selectedBox = undefined;
    this.clickedPoint = undefined;
    this.selectionPoint = undefined;
    this.selectedRange = undefined;
    this.pickPoint = undefined;
    this.hovered = undefined;
    this.hoverPoint = undefined;
    this.positionOverlays();
  }

  private positionOverlays(): void {
    this.positionCallout();
    this.positionHoverLabel();
  }

  private handlePointerMove(position: ViewerOffset | undefined): void {
    if (!position) {
      this.hoverToken += 1;
      this.hoverRequest = undefined;
      this.applyHover(undefined, undefined);

      return;
    }

    this.hoverRequest = position;

    if (!this.isHoverPicking) {
      void this.pickHovered();
    }
  }

  private async pickHovered(): Promise<void> {
    this.isHoverPicking = true;

    try {
      while (this.hoverRequest && this.models.size > 0 && !this.isDisposed) {
        const { offsetX, offsetY } = this.hoverRequest;

        this.hoverRequest = undefined;
        const token = this.hoverToken;
        const hit = await this.viewer.pick(offsetX, offsetY);

        if (token !== this.hoverToken || this.isDisposed) {
          continue;
        }

        const target = hit ? this.hoverResolver?.(hit.revisionId, hit.treeIndex) : undefined;

        this.applyHover(target, target ? hit?.point : undefined);
      }
    } finally {
      this.isHoverPicking = false;
    }
  }

  private applyHover(target: TwinHoverTarget | undefined, point: Vector3 | undefined): void {
    const isSelected = this.isSelectedTarget(target);
    const didStyle = this.hovered !== undefined && !this.isSelectedTarget(this.hovered);
    const isStyled = target !== undefined && !isSelected;

    const isSameTarget =
      target?.revisionId === this.hovered?.revisionId && target?.from === this.hovered?.from;

    if (!isSameTarget || didStyle !== isStyled) {
      if (this.hovered) {
        this.models.get(this.hovered.revisionId)?.setHovered(undefined);
      }

      if (isStyled) {
        this.models.get(target.revisionId)?.setHovered({ from: target.from, count: target.count });
      }

      this.viewer.setPointerCursor(target !== undefined);
    }

    this.hovered = target;
    this.hoverPoint = point;
    this.positionHoverLabel();
  }

  private isSelectedTarget(target: TwinHoverTarget | undefined): boolean {
    return (
      target !== undefined &&
      target.revisionId === this.selectedRange?.revisionId &&
      target.from === this.selectedRange.from
    );
  }

  private positionHoverLabel(): void {
    const label = this.hoverLabel;

    if (!label) {
      return;
    }

    const target = this.hovered;
    const isSelected = this.isSelectedTarget(target);

    const screen =
      target && this.hoverPoint && !isSelected
        ? this.viewer.projectToScreen(this.hoverPoint)
        : undefined;

    if (!target || !screen) {
      label.style.visibility = HIDDEN;

      return;
    }

    const viewport = this.viewer.viewportSize();

    label.textContent = target.label;
    label.style.visibility = VISIBLE;
    label.style.transform = `translate(${screen.x * viewport.width}px, ${screen.y * viewport.height}px)`;
  }

  private positionCallout(): void {
    const callout = this.callout;

    if (!callout) {
      return;
    }

    const screen = this.pickPoint ? this.viewer.projectToScreen(this.pickPoint) : undefined;

    if (!screen) {
      callout.style.visibility = HIDDEN;

      return;
    }

    const viewport = this.viewer.viewportSize();

    callout.style.visibility = VISIBLE;

    this.placeCallout(
      callout,
      { x: screen.x * viewport.width, y: screen.y * viewport.height },
      viewport,
    );
  }

  private startFrameLoop(): void {
    if (this.frameHandle === undefined) {
      this.frameHandle = this.frames.request(this.tick);
    }
  }

  private readonly tick = (): void => {
    if (this.isDisposed) {
      return;
    }

    this.sizedFrames = this.hasViewportSize() ? this.sizedFrames + 1 : 0;

    if (this.isFocusPending && this.sizedFrames >= FOCUS_SETTLE_FRAMES) {
      this.isFocusPending = false;

      if (this.selection) {
        this.focusSelection();
      } else {
        this.focusModel();
      }
    }

    this.positionOverlays();
    this.frameHandle = this.frames.request(this.tick);
  };

  private hasViewportSize(): boolean {
    const { width, height } = this.viewer.viewportSize();

    return width > 0 && height > 0;
  }
}

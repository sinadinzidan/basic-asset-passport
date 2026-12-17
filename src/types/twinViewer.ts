import type { Box3, Color, Vector3 } from 'three';

import type { TwinModelKind } from '../enums/twinModelKind';

import type { TwinSceneCamera, TwinSceneModel } from './scene';
import type { TwinHoverTarget, TwinModelReference } from './twin';

export interface TwinModelPort {
  readonly revisionId: number;
  mapTreeIndexToNodeId(treeIndex: number): Promise<number>;
  mapNodeIdToTreeIndex(nodeId: number): Promise<number>;
  getNodeBox(treeIndex: number): Promise<Box3>;
  getNodeBoxes(nodeIds: number[]): Promise<Box3[]>;
  getSubtreeRange(treeIndex: number): Promise<TreeIndexRange>;
  setHovered(range: TreeIndexRange | undefined): void;
  highlight(treeIndex: number | undefined): Promise<void>;
  setGhosted(isGhosted: boolean): void;
}

export type ViewerPick = { revisionId: number; treeIndex: number; point: Vector3 };

export type TreeIndexRange = { from: number; count: number };

export type HoverResolver = (revisionId: number, treeIndex: number) => TwinHoverTarget | undefined;

export type ViewerOffset = { offsetX: number; offsetY: number };

export type ScreenPoint = { x: number; y: number };
export type ScreenSize = { width: number; height: number };
export type ViewerInsets = { left: number; right: number };

export type PinCandidate = { key: string; point: ScreenPoint; distance: number; size: ScreenSize };
export type PlacedPin = { key: string; point: ScreenPoint };
export type PinRectangle = { left: number; top: number; right: number; bottom: number };

export type CalloutPlacer = (
  element: HTMLElement,
  anchor: ScreenPoint,
  viewport: ScreenSize,
) => void;

export interface TwinViewerPort {
  determineModelKind(reference: TwinModelReference): Promise<TwinModelKind>;
  loadCadModel(model: TwinSceneModel): Promise<TwinModelPort>;
  removeModel(model: TwinModelPort): void;
  onClick(handler: (offsetX: number, offsetY: number) => void): () => void;
  pick(offsetX: number, offsetY: number): Promise<ViewerPick | undefined>;
  fitToModels(models: TwinModelPort[]): void;
  getModelsBox(models: TwinModelPort[]): Box3;
  getCameraPosition(): Vector3;
  setCamera(camera: TwinSceneCamera): void;
  fitToBox(box: Box3): void;
  setBackground(color: Color): void;
  onPointerMove(handler: (position: ViewerOffset | undefined) => void): () => void;
  setPointerCursor(isPointer: boolean): void;
  onCameraChange(handler: () => void): () => void;
  projectToScreen(point: Vector3): ScreenPoint | undefined;
  viewportSize(): ScreenSize;
  dispose(): void;
}

export interface FrameScheduler {
  request(callback: (timeMilliseconds: number) => void): number;
  cancel(handle: number): void;
}

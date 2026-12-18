import type { Cognite3DViewer, DataSourceType } from '@cognite/reveal';
import type {
  RevealWidgetCameraController,
  RevealWidgetController,
  RevealWidgetProps,
} from '@cognite/reveal-widget';
import type { CogniteClient } from '@cognite/sdk';
import type { ComponentType, PropsWithChildren } from 'react';
import type { Root } from 'react-dom/client';

import type { TwinScene } from '../../../types/scene';

export type WidgetRevealViewer = Pick<
  Cognite3DViewer<DataSourceType>,
  | 'models'
  | 'determineModelType'
  | 'getIntersectionFromPixel'
  | 'fitCameraToModels'
  | 'fitCameraToBoundingBox'
  | 'setBackgroundColor'
  | 'on'
  | 'off'
  | 'worldToScreen'
>;

export type WidgetCameraController = Pick<
  RevealWidgetCameraController,
  'getCameraState' | 'setCameraState'
>;

export type WidgetResourceController = Pick<RevealWidgetController, 'addResource'>;

export type WidgetController = WidgetResourceController & {
  cameraController: WidgetCameraController;
};

export type RevealWidgetBinding = {
  RevealWidget: ComponentType<PropsWithChildren<RevealWidgetProps>>;
  useReveal: () => WidgetRevealViewer;
};

export type WidgetRoot = Pick<Root, 'render' | 'unmount'>;

export type MountedWidgetViewer = {
  viewer: WidgetRevealViewer;
  controller: WidgetController;
  host: HTMLElement;
  unmount: () => void;
};

export type WidgetViewerRequest = {
  container: HTMLElement;
  sdk: CogniteClient;
  isCoreDataModelOnly: boolean;
  getScene: () => TwinScene | undefined;
};

export type WidgetEnvironment = {
  binding: RevealWidgetBinding;
  createRoot: (element: HTMLElement) => WidgetRoot;
  defer: (callback: () => void) => void;
  delay: (milliseconds: number) => Promise<void>;
};

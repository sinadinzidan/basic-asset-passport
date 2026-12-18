import { createElement } from 'react';

import { WidgetViewerHost } from '../components/WidgetViewerHost';
import { WIDGET_HOST_CLASS_NAME } from '../constants/revealWidget';
import type {
  MountedWidgetViewer,
  WidgetEnvironment,
  WidgetResourceController,
  WidgetRevealViewer,
  WidgetViewerRequest,
} from '../types/revealWidget';

export type MountWidgetViewerOptions = Pick<
  WidgetViewerRequest,
  'container' | 'sdk' | 'isCoreDataModelOnly'
> &
  Pick<WidgetEnvironment, 'binding' | 'createRoot' | 'defer'>;

export function mountWidgetViewer({
  container,
  sdk,
  isCoreDataModelOnly,
  binding,
  createRoot,
  defer,
}: MountWidgetViewerOptions): Promise<MountedWidgetViewer> {
  const host = document.createElement('div');

  host.className = WIDGET_HOST_CLASS_NAME;
  container.append(host);

  const root = createRoot(host);
  let isUnmounted = false;

  const unmount = () => {
    if (isUnmounted) return;

    isUnmounted = true;

    defer(() => {
      root.unmount();
      host.remove();
    });
  };

  return new Promise((resolve, reject) => {
    let viewer: WidgetRevealViewer | undefined;
    let controller: WidgetResourceController | undefined;
    let isSettled = false;

    const settle = () => {
      if (isSettled || !viewer || !controller) return;

      isSettled = true;
      resolve({ viewer, controller, host, unmount });
    };

    const handleError = (error: Error) => {
      if (isSettled) return;

      isSettled = true;
      unmount();
      reject(error);
    };

    root.render(
      createElement(WidgetViewerHost, {
        binding,
        sdk,
        isCoreDataModelOnly,
        onController: (next) => {
          controller = next;
          settle();
        },
        onViewer: (next) => {
          viewer = next;
          settle();
        },
        onError: handleError,
      }),
    );
  });
}

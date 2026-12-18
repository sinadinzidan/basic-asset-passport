import type { TwinViewerPort } from '../../../types/twinViewer';
import type { WidgetEnvironment, WidgetViewerRequest } from '../types/revealWidget';

import { mountWidgetViewer } from './mountWidgetViewer';
import { createWidgetControllerSession } from './widgetControllerSession';
import { createWidgetTwinViewer } from './widgetTwinViewer';

export async function openWidgetTwinViewer(
  { container, sdk, isCoreDataModelOnly, getScene }: WidgetViewerRequest,
  { binding, createRoot, defer, delay }: WidgetEnvironment,
): Promise<TwinViewerPort> {
  const mounted = await mountWidgetViewer({
    container,
    sdk,
    isCoreDataModelOnly,
    binding,
    createRoot,
    defer,
  });

  return createWidgetTwinViewer({
    mounted,
    session: createWidgetControllerSession(mounted.controller),
    getScene,
    delay,
  });
}

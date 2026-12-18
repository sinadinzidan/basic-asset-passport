import { useReveal } from '@cognite/reveal-components/ui/components';
import { RevealWidget } from '@cognite/reveal-widget';
import { createRoot } from 'react-dom/client';

import type { TwinViewerPort } from '../../../types/twinViewer';
import type { WidgetEnvironment, WidgetViewerRequest } from '../types/revealWidget';

import { openWidgetTwinViewer } from './openWidgetTwinViewer';

const environment: WidgetEnvironment = {
  binding: { RevealWidget, useReveal },
  createRoot,
  defer: (callback) => {
    window.setTimeout(callback);
  },
  delay: (milliseconds) =>
    new Promise((resolve) => {
      window.setTimeout(resolve, milliseconds);
    }),
};

export function createRevealWidgetViewer(request: WidgetViewerRequest): Promise<TwinViewerPort> {
  return openWidgetTwinViewer(request, environment);
}

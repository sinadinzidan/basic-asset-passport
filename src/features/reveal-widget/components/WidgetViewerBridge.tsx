import { useEffect } from 'react';

import { useWidgetBinding } from '../hooks/useWidgetBinding';
import type { WidgetRevealViewer } from '../types/revealWidget';

type WidgetViewerBridgeProps = {
  onViewer: (viewer: WidgetRevealViewer) => void;
};

export function WidgetViewerBridge({ onViewer }: WidgetViewerBridgeProps) {
  const { useReveal } = useWidgetBinding();
  const viewer = useReveal();

  useEffect(() => {
    onViewer(viewer);
  }, [viewer, onViewer]);

  return null;
}

import type { RevealWidgetController } from '@cognite/reveal-widget';
import type { CogniteClient } from '@cognite/sdk';

import { REVEAL_WIDGET_APP_IDENTIFIER, REVEAL_WIDGET_TRACKING } from '../constants/revealWidget';
import { WidgetBindingContext } from '../hooks/useWidgetBinding';
import type { RevealWidgetBinding, WidgetRevealViewer } from '../types/revealWidget';

import { WidgetErrorBoundary } from './WidgetErrorBoundary';
import { WidgetViewerBridge } from './WidgetViewerBridge';

type WidgetViewerHostProps = {
  binding: RevealWidgetBinding;
  sdk: CogniteClient;
  isCoreDataModelOnly: boolean;
  onController: (controller: RevealWidgetController | undefined) => void;
  onViewer: (viewer: WidgetRevealViewer) => void;
  onError: (error: Error) => void;
};

export function WidgetViewerHost({
  binding,
  sdk,
  isCoreDataModelOnly,
  onController,
  onViewer,
  onError,
}: WidgetViewerHostProps) {
  const { RevealWidget } = binding;

  return (
    <WidgetErrorBoundary onError={onError}>
      <WidgetBindingContext.Provider value={binding}>
        <RevealWidget
          viewerOptions={{ sdk, useCoreDm: isCoreDataModelOnly }}
          appIdentifier={REVEAL_WIDGET_APP_IDENTIFIER}
          tracking={REVEAL_WIDGET_TRACKING}
          setControllerRef={onController}
        >
          <WidgetViewerBridge onViewer={onViewer} />
        </RevealWidget>
      </WidgetBindingContext.Provider>
    </WidgetErrorBoundary>
  );
}

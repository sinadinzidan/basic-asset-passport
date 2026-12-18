import { lazy, Suspense } from 'react';

import { LoadingNotice } from '../../../components/general';
import { WIDGET_ENGINE_LOADING_MESSAGE } from '../constants/revealWidget';

const WidgetThreeDView = lazy(() =>
  import('./WidgetThreeDView').then((module) => ({ default: module.WidgetThreeDView })),
);

export function RevealWidgetThreeDView() {
  return (
    <Suspense fallback={<LoadingNotice message={WIDGET_ENGINE_LOADING_MESSAGE} />}>
      <WidgetThreeDView />
    </Suspense>
  );
}

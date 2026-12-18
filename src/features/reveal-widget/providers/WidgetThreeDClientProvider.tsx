import type { ReactNode } from 'react';

import { ThreeDClientContext } from '../../../hooks/assets/three-d/useThreeDClient';
import { useWidgetThreeDClient } from '../hooks/useWidgetThreeDClient';

type WidgetThreeDClientProviderProps = {
  children: ReactNode;
};

export function WidgetThreeDClientProvider({ children }: WidgetThreeDClientProviderProps) {
  const widgetClient = useWidgetThreeDClient();

  return (
    <ThreeDClientContext.Provider value={widgetClient}>{children}</ThreeDClientContext.Provider>
  );
}

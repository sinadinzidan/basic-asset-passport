import { createContext, useContext } from 'react';

import { WIDGET_BINDING_MISSING_MESSAGE } from '../constants/revealWidget';
import type { RevealWidgetBinding } from '../types/revealWidget';

export const WidgetBindingContext = createContext<RevealWidgetBinding | null>(null);

export function useWidgetBinding(): RevealWidgetBinding {
  const binding = useContext(WidgetBindingContext);

  if (binding === null) throw new Error(WIDGET_BINDING_MISSING_MESSAGE);

  return binding;
}

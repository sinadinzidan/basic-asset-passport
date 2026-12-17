import { createContext, useContext } from 'react';

import type { DiagramContextType } from '../../../types/assetDiagram';

export const DiagramContext = createContext<DiagramContextType | null>(null);

export function useDiagramContext(): DiagramContextType {
  const context = useContext(DiagramContext);

  if (context === null) {
    throw new Error('useDiagramContext must be used inside a DiagramContext provider.');
  }

  return context;
}

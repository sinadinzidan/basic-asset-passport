import type { CogniteClient } from '@cognite/sdk';
import { createContext, useContext } from 'react';

import type { AssetDiagramRepository } from '../../../services/assets/diagrams/assetDiagramRepository';

export type DiagramContextType = {
  repository: AssetDiagramRepository;
  fileClient?: CogniteClient;
};

export const DiagramContext = createContext<DiagramContextType | null>(null);

export function useDiagramContext(): DiagramContextType {
  const context = useContext(DiagramContext);

  if (context === null) {
    throw new Error('useDiagramContext must be used inside a DiagramContext provider.');
  }

  return context;
}

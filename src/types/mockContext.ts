import type { DiagramContextType } from '../hooks/assets/diagrams/useDiagramContext';
import type { SceneRepository } from '../services/assets/three-d/sceneRepository';
import type { ThreeDModelRepository } from '../services/assets/three-d/threeDModelRepository';

import type { AgentContextType } from './agent';
import type { AssetContextType } from './assetContext';
import type { DocumentFileContextType } from './documentFileContext';
import type { ThreeDContextType } from './threeDContext';
import type { TimeseriesContextType } from './timeseries';

export type MockContexts = {
  assetContext: AssetContextType;
  documentFileContext: DocumentFileContextType;
  timeseriesContext: TimeseriesContextType;
  agentContext: AgentContextType;
  threeDContext: ThreeDContextType;
  sceneRepository: SceneRepository;
  threeDModelRepository: ThreeDModelRepository;
  diagramContext: DiagramContextType;
};

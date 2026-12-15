import { AgentClientContext } from '../../hooks/agents/useAgentClient';
import { DiagramContext } from '../../hooks/assets/diagrams/useDiagramContext';
import { DocumentFileClientContext } from '../../hooks/assets/documents/useDocumentFileClient';
import { ThreeDClientContext } from '../../hooks/assets/three-d/useThreeDClient';
import { UseTwinNodeContext } from '../../hooks/assets/three-d/useTwinNode';
import { UseTwinSceneContextContext } from '../../hooks/assets/three-d/useTwinSceneContext';
import { UseTwinScenesContext } from '../../hooks/assets/three-d/useTwinScenes';
import { TimeseriesClientContext } from '../../hooks/assets/timeseries/useTimeseriesClient';
import { AssetClientContext } from '../../hooks/assets/useAssetClient';
import { Assets } from '../../pages/assets/Assets';
import { NavigationProvider } from '../../providers/general/NavigationProvider';
import type { MockContexts } from '../../types/mockContext';
import { AgentHelper } from '../agents';

import { MockModeNotice } from './MockModeNotice';

type MockAppContentProps = {
  mockContexts: MockContexts;
};

export function MockAppContent({ mockContexts }: MockAppContentProps) {
  const { sceneRepository, threeDModelRepository } = mockContexts;
  const scenes = { createSceneRepository: () => sceneRepository };
  const models = { createThreeDModelRepository: () => threeDModelRepository };

  return (
    <NavigationProvider api={null}>
      <MockModeNotice />
      <AssetClientContext.Provider value={mockContexts.assetContext}>
        <DocumentFileClientContext.Provider value={mockContexts.documentFileContext}>
          <TimeseriesClientContext.Provider value={mockContexts.timeseriesContext}>
            <ThreeDClientContext.Provider value={mockContexts.threeDContext}>
              <UseTwinScenesContext.Provider value={scenes}>
                <UseTwinSceneContextContext.Provider value={models}>
                  <UseTwinNodeContext.Provider value={models}>
                    <DiagramContext.Provider value={mockContexts.diagramContext}>
                      <Assets />
                    </DiagramContext.Provider>
                  </UseTwinNodeContext.Provider>
                </UseTwinSceneContextContext.Provider>
              </UseTwinScenesContext.Provider>
            </ThreeDClientContext.Provider>
          </TimeseriesClientContext.Provider>
        </DocumentFileClientContext.Provider>
      </AssetClientContext.Provider>
      <AgentClientContext.Provider value={mockContexts.agentContext}>
        <AgentHelper />
      </AgentClientContext.Provider>
    </NavigationProvider>
  );
}

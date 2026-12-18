import { useCogniteSdk } from '@cognite/app-sdk/react';
import { createContext, useContext, useEffect, useMemo, useRef } from 'react';

import { useThreeDClient } from '../../../hooks/assets/three-d/useThreeDClient';
import { useTwinScenes } from '../../../hooks/assets/three-d/useTwinScenes';
import { useNavigationState } from '../../../hooks/general/useNavigationState';
import { chooseScene } from '../../../lib/twin/sceneRules';
import type { TwinScene } from '../../../types/scene';
import type { ThreeDContextType } from '../../../types/threeDContext';
import type { TwinViewerPort } from '../../../types/twinViewer';
import { isCoreDataModelProject } from '../constants/revealWidget';
import type { WidgetViewerRequest } from '../types/revealWidget';

type RevealWidgetEngine = {
  createRevealWidgetViewer: (request: WidgetViewerRequest) => Promise<TwinViewerPort>;
};

const defaultDeps: {
  loadWidgetEngine: () => Promise<RevealWidgetEngine>;
  isCoreDataModelOnly: boolean;
} = {
  loadWidgetEngine: () => import('../services/revealWidgetEngine'),
  isCoreDataModelOnly: isCoreDataModelProject,
};

export type UseWidgetThreeDClientContextType = typeof defaultDeps;
export const UseWidgetThreeDClientContext =
  createContext<UseWidgetThreeDClientContextType>(defaultDeps);

const NO_SCENES: TwinScene[] = [];

export function useWidgetThreeDClient(): ThreeDContextType {
  const { loadWidgetEngine, isCoreDataModelOnly } = useContext(UseWidgetThreeDClientContext);
  const client = useThreeDClient();
  const sdk = useCogniteSdk();
  const scenesState = useTwinScenes();
  const savedSceneKey = useNavigationState((store) => store.navigationState.twinScene);

  const selectedSceneReference = useRef<TwinScene | undefined>(undefined);

  const selectedScene = chooseScene(scenesState.data ?? NO_SCENES, savedSceneKey);

  const widgetClient = useMemo<ThreeDContextType>(
    () => ({
      ...client,
      createViewer: async (container) => {
        const engine = await loadWidgetEngine();

        return engine.createRevealWidgetViewer({
          container,
          sdk,
          isCoreDataModelOnly,
          getScene: () => selectedSceneReference.current,
        });
      },
    }),
    [client, sdk, loadWidgetEngine, isCoreDataModelOnly],
  );

  useEffect(() => {
    selectedSceneReference.current = selectedScene;
  }, [selectedScene]);

  return widgetClient;
}

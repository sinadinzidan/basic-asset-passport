import { findScenePlant } from '../../../lib/plants';
import { usePlantNames } from '../usePlantNames';

const NO_PLANTS: string[] = [];

export function useScenePlant(sceneName: string | undefined) {
  const plants = usePlantNames();

  return {
    plantName: findScenePlant(sceneName, plants.data ?? NO_PLANTS),
    isPending: plants.isPending,
  };
}

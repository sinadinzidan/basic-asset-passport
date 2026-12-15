import { compactTag } from './twin/twinRules';

export const sortPlantNames = (plantNames: readonly string[]): string[] =>
  [...plantNames].sort((first, second) =>
    first.localeCompare(second, undefined, { sensitivity: 'base' }),
  );

export function findScenePlant(
  sceneName: string | undefined,
  plantNames: readonly string[],
): string | undefined {
  const scene = compactTag(sceneName ?? '');

  if (!scene) return undefined;

  const plants = plantNames.map((plantName) => ({ plantName, key: compactTag(plantName) }));

  return (
    plants.find(({ key }) => key === scene) ??
    plants.find(({ key }) => key.includes(scene)) ??
    plants.find(({ key }) => key.length > 0 && scene.includes(key))
  )?.plantName;
}

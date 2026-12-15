import { describe, expect, it } from 'vitest';

import { findScenePlant, sortPlantNames } from '../plants';

describe(sortPlantNames.name, () => {
  it('sorts the plant names alphabetically, ignoring case', () => {
    expect(sortPlantNames(['ruwais', 'Habshan', 'Bab'])).toEqual(['Bab', 'Habshan', 'ruwais']);
  });
});

describe(findScenePlant.name, () => {
  const plants = ['Habshan', 'Ruwais', 'Ruwais Refinery West'];

  it('picks the plant with the same name as the scene, ignoring case and punctuation', () => {
    expect(findScenePlant('RUWAIS', plants)).toBe('Ruwais');
  });

  it('picks a plant whose name holds the scene name', () => {
    expect(findScenePlant('Habshan', ['Habshan Gas Plant'])).toBe('Habshan Gas Plant');
  });

  it('picks a plant whose name the scene name holds', () => {
    expect(findScenePlant('Habshan 3D model', plants)).toBe('Habshan');
  });

  it('picks no plant when nothing matches', () => {
    expect(findScenePlant('Offshore platform', plants)).toBeUndefined();
  });

  it('picks no plant without a scene', () => {
    expect(findScenePlant(undefined, plants)).toBeUndefined();
  });
});

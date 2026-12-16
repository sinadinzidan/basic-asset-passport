import { describe, expect, it } from 'vitest';

import { compareDiagramNames } from '../diagramNames';

describe(compareDiagramNames.name, () => {
  it('orders the numbers in P&ID names by value', () => {
    expect(['P&ID 10', 'P&ID 2', 'P&ID 1'].sort(compareDiagramNames)).toEqual([
      'P&ID 1',
      'P&ID 2',
      'P&ID 10',
    ]);
  });

  it('orders names without numbers alphabetically', () => {
    expect(['Utility', 'Process', 'Flare'].sort(compareDiagramNames)).toEqual([
      'Flare',
      'Process',
      'Utility',
    ]);
  });
});

import { describe, expect, it } from 'vitest';

import { compareNames } from '../compareNames';

describe(compareNames.name, () => {
  it('sorts names alphabetically', () => {
    expect(['Valve', 'Pump', 'Compressor'].sort(compareNames)).toEqual([
      'Compressor',
      'Pump',
      'Valve',
    ]);
  });

  it('ignores letter case and accents', () => {
    expect(compareNames('pump', 'Pump')).toBe(0);
    expect(compareNames('Pompe', 'Pômpe')).toBe(0);
  });
});

import { describe, expect, it } from 'vitest';

import { compactTag } from '../compactTag';

describe(compactTag.name, () => {
  it('upper-cases the text and drops separators', () => {
    expect(compactTag('p-101/a b')).toBe('P101AB');
  });

  it('is empty for text without letters or digits', () => {
    expect(compactTag(' -/ ')).toBe('');
  });
});

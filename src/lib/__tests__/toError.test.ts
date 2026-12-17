import { describe, expect, it } from 'vitest';

import { toError } from '../toError';

describe(toError.name, () => {
  it('keeps an error as it is', () => {
    const error = new Error('Model failed');

    expect(toError(error)).toBe(error);
  });

  it('wraps anything else in an error with its text', () => {
    const error = toError('WebGL unavailable');

    expect(error).toBeInstanceOf(Error);
    expect(error.message).toBe('WebGL unavailable');
  });
});

import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { makeThreeDClient } from '../../../../__mocks__/threeD';
import { ThreeDClientContext, useThreeDClient } from '../useThreeDClient';

describe(useThreeDClient.name, () => {
  it('returns the client from the provider', () => {
    const client = makeThreeDClient();

    const { result } = renderHook(() => useThreeDClient(), {
      wrapper: ({ children }: { children: ReactNode }) => (
        <ThreeDClientContext.Provider value={client}>{children}</ThreeDClientContext.Provider>
      ),
    });

    expect(result.current).toBe(client);
  });

  it('fails clearly when used outside a provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});

    expect(() => renderHook(() => useThreeDClient())).toThrow(
      'useThreeDClient must be used inside',
    );
  });
});

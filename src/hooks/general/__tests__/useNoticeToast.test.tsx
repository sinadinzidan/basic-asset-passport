import { renderHook } from '@testing-library/react';
import type { ReactNode } from 'react';
import { describe, expect, it, vi } from 'vitest';

import { NoticeToastContext, useNoticeToast, type NoticeToast } from '../useNoticeToast';

describe(useNoticeToast.name, () => {
  it('returns the injected info and error toasts', () => {
    // Arrange
    const notices: NoticeToast = { showInfo: vi.fn(), showError: vi.fn() };

    function Wrapper({ children }: { children: ReactNode }) {
      return <NoticeToastContext.Provider value={notices}>{children}</NoticeToastContext.Provider>;
    }

    // Act
    const { result } = renderHook(() => useNoticeToast(), { wrapper: Wrapper });

    result.current.showInfo('Nothing found.');
    result.current.showError('Failed.');

    // Assert
    expect(notices.showInfo).toHaveBeenCalledWith('Nothing found.');
    expect(notices.showError).toHaveBeenCalledWith('Failed.');
  });
});

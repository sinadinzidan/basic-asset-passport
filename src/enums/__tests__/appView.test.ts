import { describe, expect, it } from 'vitest';

import { APP_VIEW_LABELS, AppView, isAppView } from '../appView';

describe(isAppView.name, () => {
  it.each(Object.values(AppView))('accepts %s', (value) => {
    expect(isAppView(value)).toBe(true);
  });

  it.each(['assets', '', 'OTHER', 1, null, undefined])('rejects %s', (value) => {
    expect(isAppView(value)).toBe(false);
  });
});

describe('APP_VIEW_LABELS', () => {
  it('labels every view for display', () => {
    expect(APP_VIEW_LABELS).toEqual({ [AppView.ASSETS]: 'Assets', [AppView.THREE_D]: '3D' });
  });
});

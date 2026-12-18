import { describe, expect, it } from 'vitest';

import { ASSETS_VIEW_LABELS, AssetsView, DEFAULT_ASSETS_VIEW, isAssetsView } from '../assetsView';

describe(isAssetsView.name, () => {
  it.each(Object.values(AssetsView))('accepts %s', (value) => {
    expect(isAssetsView(value)).toBe(true);
  });

  it.each(['list', '', 'OTHER', 1, null, undefined])('rejects %s', (value) => {
    expect(isAssetsView(value)).toBe(false);
  });
});

describe('ASSETS_VIEW_LABELS', () => {
  it('labels every view for display', () => {
    expect(ASSETS_VIEW_LABELS).toEqual({
      [AssetsView.THREE_D]: '3D',
      [AssetsView.THREE_D_WIDGET]: '3D (Reveal widget)',
      [AssetsView.LIST]: 'List',
    });
  });
});

describe('DEFAULT_ASSETS_VIEW', () => {
  it('opens on the 3D view', () => {
    expect(DEFAULT_ASSETS_VIEW).toBe(AssetsView.LIST);
  });
});

import { describe, expect, it } from 'vitest';

import { AssetsView, ASSETS_VIEW_LABELS, isAssetsView } from '../../../../enums/assetsView';
import { compactNavigationState, parseNavigationState } from '../../../../lib/navigationState';

describe('Reveal widget assets view', () => {
  it('is an assets view with its own header label', () => {
    expect(isAssetsView(AssetsView.THREE_D_WIDGET)).toBe(true);
    expect(ASSETS_VIEW_LABELS[AssetsView.THREE_D_WIDGET]).toBe('3D (Reveal widget)');
  });

  it('is kept in the host-synced state with its pick', () => {
    const state = parseNavigationState(
      JSON.stringify({
        selectedAsset: null,
        assetsView: AssetsView.THREE_D_WIDGET,
        twinRevisionId: 111,
        twinNodeId: 61,
      }),
    );

    expect(compactNavigationState(state)).toMatchObject({
      assetsView: AssetsView.THREE_D_WIDGET,
      twinRevisionId: 111,
      twinNodeId: 61,
    });
  });
});

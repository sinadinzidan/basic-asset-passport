import { describe, expect, it } from 'vitest';

import { AssetsView } from '../../enums/assetsView';
import { AssetTab } from '../../enums/assetTab';
import { DEFAULT_NAVIGATION_STATE, parseNavigationState } from '../navigationState';

describe(parseNavigationState.name, () => {
  const selectedAsset = { space: 'asset-space', externalId: 'asset-1' };

  it('restores a valid selection and tab', () => {
    const initialState = JSON.stringify({
      selectedAsset,
      activeAssetTab: AssetTab.EQUIPMENTS,
    });

    expect(parseNavigationState(initialState)).toEqual({
      selectedAsset,
      activeAssetTab: AssetTab.EQUIPMENTS,
    });
  });

  it('restores the search text, trimmed', () => {
    const initialState = JSON.stringify({
      selectedAsset,
      searchQuery: '  pump ',
    });

    expect(parseNavigationState(initialState)).toMatchObject({
      searchQuery: 'pump',
    });
  });

  it('drops a blank or non-text search', () => {
    expect(parseNavigationState(JSON.stringify({ searchQuery: '   ' }))).not.toHaveProperty(
      'searchQuery',
    );
    expect(parseNavigationState(JSON.stringify({ searchQuery: 12 }))).not.toHaveProperty(
      'searchQuery',
    );
  });

  it('restores the page of the asset table as its trail of cursors', () => {
    const initialState = JSON.stringify({
      assetTableCursors: ['cursor-2', 'cursor-3'],
    });

    expect(parseNavigationState(initialState).assetTableCursors).toEqual(['cursor-2', 'cursor-3']);
  });

  it.each([
    ['not a list', 'cursor-2'],
    ['empty', []],
    ['holding a non-text cursor', ['cursor-2', 3]],
    ['holding an empty cursor', ['cursor-2', '']],
  ])('drops a cursor trail that is %s', (_description, assetTableCursors) => {
    const initialState = JSON.stringify({ assetTableCursors });

    expect(parseNavigationState(initialState)).not.toHaveProperty('assetTableCursors');
  });

  it('drops the cursor trail of a search, which has no pages', () => {
    const initialState = JSON.stringify({
      searchQuery: 'pump',
      assetTableCursors: ['cursor-2'],
    });

    expect(parseNavigationState(initialState)).not.toHaveProperty('assetTableCursors');
  });

  it('falls back to the properties tab for an unknown tab', () => {
    const initialState = JSON.stringify({
      selectedAsset,
      activeAssetTab: 'unknown',
    });

    expect(parseNavigationState(initialState)).toEqual({
      selectedAsset,
      activeAssetTab: AssetTab.PROPERTIES,
    });
  });

  it('restores an open chart together with its asset', () => {
    const timeseriesChart = { sig: 'ts:PI.1', range: 'LAST_7_DAYS' };
    const initialState = JSON.stringify({ selectedAsset, timeseriesChart });

    expect(parseNavigationState(initialState).timeseriesChart).toEqual(timeseriesChart);
  });

  it.each([
    ['not a record', 'text'],
    ['empty', {}],
    ['holding a non-string', { sig: 1 }],
  ])('drops a chart that is %s', (_description, timeseriesChart) => {
    const initialState = JSON.stringify({ selectedAsset, timeseriesChart });

    expect(parseNavigationState(initialState)).not.toHaveProperty('timeseriesChart');
  });

  it('drops a chart when no asset is open', () => {
    const initialState = JSON.stringify({ timeseriesChart: { sig: 'a' } });

    expect(parseNavigationState(initialState)).not.toHaveProperty('timeseriesChart');
  });

  it('restores a chart opened from the 3D callout together with its pick', () => {
    const timeseriesChart = { sig: 'ts:PI.1' };
    const initialState = JSON.stringify({
      assetsView: 'THREE_D',
      twinRevisionId: 111,
      twinNodeId: 61,
      timeseriesChart,
    });

    expect(parseNavigationState(initialState).timeseriesChart).toEqual(timeseriesChart);
  });

  it('drops a 3D chart when nothing is picked', () => {
    const initialState = JSON.stringify({ assetsView: 'THREE_D', timeseriesChart: { sig: 'a' } });

    expect(parseNavigationState(initialState)).not.toHaveProperty('timeseriesChart');
  });

  it('drops a 3D chart when the list is open', () => {
    const initialState = JSON.stringify({
      twinRevisionId: 111,
      twinNodeId: 61,
      timeseriesChart: { sig: 'a' },
    });

    expect(parseNavigationState(initialState)).not.toHaveProperty('timeseriesChart');
  });

  it('restores a P&ID opened from the 3D callout together with its pick', () => {
    const twinDiagram = { space: 'file-space', externalId: 'PID-1', page: 2 };
    const initialState = JSON.stringify({
      assetsView: 'THREE_D',
      twinRevisionId: 111,
      twinNodeId: 61,
      twinDiagram,
    });

    expect(parseNavigationState(initialState).twinDiagram).toEqual(twinDiagram);
  });

  it('restores a P&ID opened for an asset that is not in the 3D scene', () => {
    const twinDiagram = { space: 'file-space', externalId: 'PID-1', page: 2 };
    const initialState = JSON.stringify({
      assetsView: 'THREE_D',
      threeDAsset: { space: 'asset-space', externalId: 'FLOC-1' },
      twinDiagram,
    });

    expect(parseNavigationState(initialState).twinDiagram).toEqual(twinDiagram);
  });

  it.each([
    ['without a pick', { assetsView: 'THREE_D' }],
    ['on the list', { twinRevisionId: 111, twinNodeId: 61 }],
  ])('drops a P&ID %s', (_description, state) => {
    const initialState = JSON.stringify({
      ...state,
      twinDiagram: { space: 'file-space', externalId: 'PID-1', page: 1 },
    });

    expect(parseNavigationState(initialState)).not.toHaveProperty('twinDiagram');
  });

  it.each([
    ['with no file', { page: 1 }],
    ['on page zero', { space: 'file-space', externalId: 'PID-1', page: 0 }],
  ])('drops a P&ID %s', (_description, twinDiagram) => {
    const initialState = JSON.stringify({
      assetsView: 'THREE_D',
      twinRevisionId: 111,
      twinNodeId: 61,
      twinDiagram,
    });

    expect(parseNavigationState(initialState)).not.toHaveProperty('twinDiagram');
  });

  it('drops a selection that is not an asset identifier', () => {
    const initialState = JSON.stringify({ selectedAsset: { space: 1 } });

    expect(parseNavigationState(initialState).selectedAsset).toBeNull();
  });

  it.each([undefined, '', 'not json', '[]', 'null', '"text"'])(
    'returns the default state for %j',
    (initialState) => {
      expect(parseNavigationState(initialState)).toEqual(DEFAULT_NAVIGATION_STATE);
    },
  );

  it('restores an open assistant panel', () => {
    const state = parseNavigationState(JSON.stringify({ isAssistantOpen: true }));

    expect(state.isAssistantOpen).toBe(true);
  });

  it.each([false, 'true', 1, null])('leaves the assistant panel closed for %j', (value) => {
    const state = parseNavigationState(JSON.stringify({ isAssistantOpen: value }));

    expect(state).not.toHaveProperty('isAssistantOpen');
  });

  it('restores the 3D view', () => {
    const state = parseNavigationState(JSON.stringify({ assetsView: AssetsView.THREE_D }));

    expect(state.assetsView).toBe(AssetsView.THREE_D);
  });

  it.each([AssetsView.LIST, 'OTHER', 1, null])('opens the list for %j', (assetsView) => {
    expect(parseNavigationState(JSON.stringify({ assetsView }))).not.toHaveProperty('assetsView');
  });

  it('restores the scene, the pick and X-ray of the 3D view', () => {
    const initialState = JSON.stringify({
      twinScene: ' scene:a ',
      twinRevisionId: 4,
      twinNodeId: 9,
      isTwinGhost: true,
      isTwinThreeDOnly: true,
    });

    expect(parseNavigationState(initialState)).toMatchObject({
      twinScene: 'scene:a',
      twinRevisionId: 4,
      twinNodeId: 9,
      isTwinGhost: true,
      isTwinThreeDOnly: true,
    });
  });

  it('drops a blank scene', () => {
    const state = parseNavigationState(JSON.stringify({ twinScene: '  ' }));

    expect(state).not.toHaveProperty('twinScene');
  });

  it('restores the expanded assets of the 3D asset tree and drops an empty list', () => {
    expect(
      parseNavigationState(JSON.stringify({ twinExpandedAssets: ['s:FLOC-1'] })),
    ).toMatchObject({ twinExpandedAssets: ['s:FLOC-1'] });
    expect(parseNavigationState(JSON.stringify({ twinExpandedAssets: [] }))).not.toHaveProperty(
      'twinExpandedAssets',
    );
  });

  it.each([
    [{ twinRevisionId: 4 }],
    [{ twinNodeId: 9 }],
    [{ twinRevisionId: 'x', twinNodeId: 9 }],
    [{ twinRevisionId: 0, twinNodeId: 9 }],
    [{ twinRevisionId: 4, twinNodeId: -1 }],
  ])('drops a pick that is not a whole revision and node (%j)', (pick) => {
    const state = parseNavigationState(JSON.stringify(pick));

    expect(state).not.toHaveProperty('twinRevisionId');
    expect(state).not.toHaveProperty('twinNodeId');
  });

  it.each([false, 'true', 1, null])('leaves X-ray off for %j', (isTwinGhost) => {
    expect(parseNavigationState(JSON.stringify({ isTwinGhost }))).not.toHaveProperty('isTwinGhost');
  });

  it('restores hidden criticality pins', () => {
    expect(parseNavigationState(JSON.stringify({ isTwinCriticalityHidden: true }))).toMatchObject({
      isTwinCriticalityHidden: true,
    });
  });

  it.each([false, 'true', 1, null])(
    'shows the criticality pins for %j, the default',
    (isTwinCriticalityHidden) => {
      expect(parseNavigationState(JSON.stringify({ isTwinCriticalityHidden }))).not.toHaveProperty(
        'isTwinCriticalityHidden',
      );
    },
  );

  it('restores the asset waiting to be shown in 3D', () => {
    const initialState = JSON.stringify({
      assetsView: AssetsView.THREE_D,
      threeDAsset: selectedAsset,
    });

    expect(parseNavigationState(initialState).threeDAsset).toEqual(selectedAsset);
  });

  it('drops an asset to show in 3D when the list is shown, an asset is open or it is not an identifier', () => {
    expect(
      parseNavigationState(
        JSON.stringify({ assetsView: AssetsView.LIST, threeDAsset: selectedAsset }),
      ),
    ).not.toHaveProperty('threeDAsset');
    expect(
      parseNavigationState(JSON.stringify({ selectedAsset, threeDAsset: selectedAsset })),
    ).not.toHaveProperty('threeDAsset');
    expect(parseNavigationState(JSON.stringify({ threeDAsset: { space: 1 } }))).not.toHaveProperty(
      'threeDAsset',
    );
  });
});

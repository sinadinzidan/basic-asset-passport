import { beforeEach, describe, expect, it, vi } from 'vitest';

import { AssetsView } from '../../enums/assetsView';
import { AssetTab } from '../../enums/assetTab';
import { TwinCanvas } from '../../enums/twinCanvas';
import { parseNavigationState } from '../../lib/navigationState';
import type { NavigationState } from '../../types/navigation';
import { createNavigationStore } from '../navigation';

const selectedAsset = { space: 'asset-space', externalId: 'asset-1' };
const TWIN_DIAGRAM = { space: 'file-space', externalId: 'PID-1', page: 2 };
const CANVAS_PID_1 = { space: 'file-space', externalId: 'PID-1', pages: [1, 2] };
const CANVAS_PID_2 = { space: 'file-space', externalId: 'PID-2', pages: [1] };
const FIRST_PAGE_STATE: NavigationState = {
  selectedAsset: null,
  activeAssetTab: AssetTab.PROPERTIES,
};

describe(createNavigationStore.name, () => {
  let onChange: (navigationState: NavigationState) => void;

  beforeEach(() => {
    onChange = vi.fn<(navigationState: NavigationState) => void>();
  });

  function makeStore(restored: object = {}) {
    return createNavigationStore({
      initialState: parseNavigationState(JSON.stringify(restored)),
      onChange,
    });
  }

  it('starts on the first page of the asset table when nothing is restored', () => {
    const store = createNavigationStore();

    expect(store.getState().navigationState).toEqual(FIRST_PAGE_STATE);
  });

  it('starts from the state it is given, and does not report it as a change', () => {
    const store = makeStore({ selectedAsset, activeAssetTab: AssetTab.EQUIPMENTS });

    expect(store.getState().navigationState).toEqual({
      selectedAsset,
      activeAssetTab: AssetTab.EQUIPMENTS,
    });
    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps one store apart from another', () => {
    const first = makeStore();
    const second = makeStore();

    first.getState().actions.selectAsset(selectedAsset);

    expect(second.getState().navigationState.selectedAsset).toBeNull();
  });

  it('gives the same actions after every change, so reading them never causes a render', () => {
    const store = makeStore();
    const { actions } = store.getState();

    actions.selectAsset(selectedAsset);

    expect(store.getState().actions).toBe(actions);
  });

  it('works with no one listening for changes', () => {
    const store = createNavigationStore();

    store.getState().actions.selectAsset(selectedAsset);

    expect(store.getState().navigationState.selectedAsset).toEqual(selectedAsset);
  });

  it('selects an asset on the properties tab and reports it', () => {
    const store = makeStore();

    store.getState().actions.selectAsset(selectedAsset);

    const expected = { selectedAsset, activeAssetTab: AssetTab.PROPERTIES };

    expect(store.getState().navigationState).toEqual(expected);
    expect(onChange).toHaveBeenCalledWith(expected);
  });

  it('changes the tab and keeps the selection', () => {
    const store = makeStore({ selectedAsset });

    store.getState().actions.changeAssetTab(AssetTab.EQUIPMENTS);

    expect(store.getState().navigationState).toEqual({
      selectedAsset,
      activeAssetTab: AssetTab.EQUIPMENTS,
    });
  });

  it('opens a chart and reports its setup', () => {
    const store = makeStore({ selectedAsset });

    store.getState().actions.changeTimeseriesChart({ sig: 'ts:PI.1' });

    expect(store.getState().navigationState.timeseriesChart).toEqual({ sig: 'ts:PI.1' });
    expect(onChange).toHaveBeenCalledWith({
      selectedAsset,
      activeAssetTab: AssetTab.PROPERTIES,
      timeseriesChart: { sig: 'ts:PI.1' },
    });
  });

  it('closes the chart when given no setup', () => {
    const store = makeStore({ selectedAsset, timeseriesChart: { sig: 'ts:PI.1' } });

    store.getState().actions.changeTimeseriesChart(null);

    expect(store.getState().navigationState).not.toHaveProperty('timeseriesChart');
  });

  it('closes the chart when the tab or the asset changes', () => {
    const store = makeStore({ selectedAsset, timeseriesChart: { sig: 'ts:PI.1' } });

    store.getState().actions.changeAssetTab(AssetTab.NOTES);
    expect(store.getState().navigationState).not.toHaveProperty('timeseriesChart');

    store.getState().actions.changeTimeseriesChart({ sig: 'ts:PI.1' });
    store.getState().actions.clearSelectedAsset();
    expect(store.getState().navigationState).not.toHaveProperty('timeseriesChart');
  });

  it('closes a chart opened from the 3D callout when the pick or the scene changes', () => {
    const store = makeStore({ twinRevisionId: 111, twinNodeId: 61 });

    store.getState().actions.changeTimeseriesChart({ sig: 'ts:PI.1' });
    store.getState().actions.changeTwinPick({ revisionId: 111, nodeId: 62 });
    expect(store.getState().navigationState).not.toHaveProperty('timeseriesChart');

    store.getState().actions.changeTimeseriesChart({ sig: 'ts:PI.1' });
    store.getState().actions.changeTwinPick(null);
    expect(store.getState().navigationState).not.toHaveProperty('timeseriesChart');

    store.getState().actions.changeTimeseriesChart({ sig: 'ts:PI.1' });
    store.getState().actions.changeTwinScene('scene:other');
    expect(store.getState().navigationState).not.toHaveProperty('timeseriesChart');
  });

  it('closes a chart opened from the 3D callout when the view switches', () => {
    const store = makeStore({
      assetsView: AssetsView.THREE_D,
      twinRevisionId: 111,
      twinNodeId: 61,
    });

    store.getState().actions.changeTimeseriesChart({ sig: 'ts:PI.1' });
    store.getState().actions.changeAssetsView(AssetsView.LIST);

    expect(store.getState().navigationState).not.toHaveProperty('timeseriesChart');
  });

  it('opens a P&ID from the 3D callout, closes the chart and reports it', () => {
    const store = makeStore({
      assetsView: AssetsView.THREE_D,
      twinRevisionId: 111,
      twinNodeId: 61,
    });

    store.getState().actions.changeTimeseriesChart({ sig: 'ts:PI.1' });

    store.getState().actions.changeTwinDiagram(TWIN_DIAGRAM);

    expect(store.getState().navigationState.twinDiagram).toEqual(TWIN_DIAGRAM);
    expect(store.getState().navigationState).not.toHaveProperty('timeseriesChart');
    expect(onChange).toHaveBeenLastCalledWith(
      expect.objectContaining({ twinDiagram: TWIN_DIAGRAM }),
    );
  });

  it('closes the P&ID when given none or when a chart opens', () => {
    const store = makeStore({
      assetsView: AssetsView.THREE_D,
      twinRevisionId: 111,
      twinNodeId: 61,
    });

    store.getState().actions.changeTwinDiagram(TWIN_DIAGRAM);
    store.getState().actions.changeTwinDiagram(null);
    expect(store.getState().navigationState).not.toHaveProperty('twinDiagram');

    store.getState().actions.changeTwinDiagram(TWIN_DIAGRAM);
    store.getState().actions.changeTimeseriesChart({ sig: 'ts:PI.1' });
    expect(store.getState().navigationState).not.toHaveProperty('twinDiagram');
  });

  it('closes the P&ID when the pick, the scene or the view changes, or an asset opens', () => {
    const store = makeStore({
      assetsView: AssetsView.THREE_D,
      twinRevisionId: 111,
      twinNodeId: 61,
    });

    store.getState().actions.changeTwinDiagram(TWIN_DIAGRAM);
    store.getState().actions.changeTwinPick({ revisionId: 111, nodeId: 62 });
    expect(store.getState().navigationState).not.toHaveProperty('twinDiagram');

    store.getState().actions.changeTwinDiagram(TWIN_DIAGRAM);
    store.getState().actions.changeTwinScene('scene:other');
    expect(store.getState().navigationState).not.toHaveProperty('twinDiagram');

    store.getState().actions.changeTwinDiagram(TWIN_DIAGRAM);
    store.getState().actions.selectAsset(selectedAsset);
    expect(store.getState().navigationState).not.toHaveProperty('twinDiagram');

    store.getState().actions.changeTwinDiagram(TWIN_DIAGRAM);
    store.getState().actions.changeAssetsView(AssetsView.LIST);
    expect(store.getState().navigationState).not.toHaveProperty('twinDiagram');
  });

  it('changes the search text and reports it', () => {
    const store = makeStore();

    store.getState().actions.changeSearchQuery('pump');

    expect(store.getState().navigationState.searchQuery).toBe('pump');
    expect(onChange).toHaveBeenCalledWith({ ...FIRST_PAGE_STATE, searchQuery: 'pump' });
  });

  it('leaves a cleared search out of the state', () => {
    const store = makeStore({ searchQuery: 'pump' });

    store.getState().actions.changeSearchQuery('');

    expect(store.getState().navigationState).not.toHaveProperty('searchQuery');
  });

  it('does not report a search that did not change', () => {
    const store = makeStore({ searchQuery: 'pump' });

    store.getState().actions.changeSearchQuery('pump');

    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the search when an asset is opened and closed', () => {
    const store = makeStore({ searchQuery: 'pump' });

    store.getState().actions.selectAsset(selectedAsset);
    store.getState().actions.clearSelectedAsset();

    expect(store.getState().navigationState.searchQuery).toBe('pump');
  });

  it('goes to the next page of the asset table and reports its cursor', () => {
    const store = makeStore();

    store.getState().actions.goToNextAssetTablePage('cursor-2');
    store.getState().actions.goToNextAssetTablePage('cursor-3');

    expect(store.getState().navigationState.assetTableCursors).toEqual(['cursor-2', 'cursor-3']);
    expect(onChange).toHaveBeenLastCalledWith({
      ...FIRST_PAGE_STATE,
      assetTableCursors: ['cursor-2', 'cursor-3'],
    });
  });

  it('goes back one page of the asset table', () => {
    const store = makeStore({ assetTableCursors: ['cursor-2', 'cursor-3'] });

    store.getState().actions.goToPreviousAssetTablePage();

    expect(store.getState().navigationState.assetTableCursors).toEqual(['cursor-2']);
  });

  it('leaves the cursors out of the state on the first page', () => {
    const store = makeStore({ assetTableCursors: ['cursor-2'] });

    store.getState().actions.goToPreviousAssetTablePage();

    expect(store.getState().navigationState).not.toHaveProperty('assetTableCursors');
    expect(onChange).toHaveBeenLastCalledWith(FIRST_PAGE_STATE);
  });

  it('returns to the first page of the asset table', () => {
    const store = makeStore({ assetTableCursors: ['cursor-2', 'cursor-3'] });

    store.getState().actions.goToFirstAssetTablePage();

    expect(store.getState().navigationState).not.toHaveProperty('assetTableCursors');
  });

  it('returns to the first page when the search changes', () => {
    const store = makeStore({ assetTableCursors: ['cursor-2'] });

    store.getState().actions.changeSearchQuery('pump');

    expect(store.getState().navigationState).not.toHaveProperty('assetTableCursors');
    expect(store.getState().navigationState.searchQuery).toBe('pump');
  });

  it('keeps the page of the asset table when an asset is opened and closed', () => {
    const store = makeStore({ assetTableCursors: ['cursor-2'] });

    store.getState().actions.selectAsset(selectedAsset);
    store.getState().actions.clearSelectedAsset();

    expect(store.getState().navigationState.assetTableCursors).toEqual(['cursor-2']);
  });

  it('clears the selection and reports it', () => {
    const store = makeStore({ selectedAsset });

    store.getState().actions.clearSelectedAsset();

    expect(store.getState().navigationState.selectedAsset).toBeNull();
    expect(onChange).toHaveBeenCalledWith(FIRST_PAGE_STATE);
  });

  it('opens the assistant panel and reports it', () => {
    const store = makeStore();

    store.getState().actions.changeAssistantOpen(true);

    expect(store.getState().navigationState.isAssistantOpen).toBe(true);
    expect(onChange).toHaveBeenCalledWith({ ...FIRST_PAGE_STATE, isAssistantOpen: true });
  });

  it('leaves the open flag out of the state once the panel closes', () => {
    const store = makeStore({ isAssistantOpen: true });

    store.getState().actions.changeAssistantOpen(false);

    expect(store.getState().navigationState).not.toHaveProperty('isAssistantOpen');
    expect(onChange).toHaveBeenCalledWith(FIRST_PAGE_STATE);
  });

  it('does not report a panel that is already as asked', () => {
    const store = makeStore();

    store.getState().actions.changeAssistantOpen(false);

    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the assistant panel open while the reader moves between assets', () => {
    const store = makeStore({ isAssistantOpen: true });

    store.getState().actions.selectAsset(selectedAsset);

    expect(store.getState().navigationState.isAssistantOpen).toBe(true);
  });

  it('opens on the list and leaves it out of the state', () => {
    const store = makeStore();

    expect(store.getState().navigationState).not.toHaveProperty('assetsView');
  });

  it('shows the 3D view and reports it', () => {
    const store = makeStore();

    store.getState().actions.changeAssetsView(AssetsView.THREE_D);

    expect(store.getState().navigationState.assetsView).toBe(AssetsView.THREE_D);
    expect(onChange).toHaveBeenCalledWith({ ...FIRST_PAGE_STATE, assetsView: AssetsView.THREE_D });
  });

  it('leaves the view out of the state when the list is shown again', () => {
    const store = makeStore({ assetsView: AssetsView.THREE_D });

    store.getState().actions.changeAssetsView(AssetsView.LIST);

    expect(store.getState().navigationState).not.toHaveProperty('assetsView');
    expect(onChange).toHaveBeenCalledWith(FIRST_PAGE_STATE);
  });

  it('does not report a view that is already shown', () => {
    const store = makeStore();

    store.getState().actions.changeAssetsView(AssetsView.LIST);

    expect(onChange).not.toHaveBeenCalled();
  });

  it('keeps the open asset and the 3D state when the view changes', () => {
    const store = makeStore({ selectedAsset, twinRevisionId: 4, twinNodeId: 9 });

    store.getState().actions.changeAssetsView(AssetsView.LIST);
    store.getState().actions.changeAssetsView(AssetsView.THREE_D);

    expect(store.getState().navigationState).toMatchObject({
      selectedAsset,
      twinRevisionId: 4,
      twinNodeId: 9,
    });
  });

  it('changes the scene, reports it and clears the pick and the expanded assets', () => {
    const store = makeStore({
      twinScene: 'scene:a',
      twinRevisionId: 4,
      twinNodeId: 9,
      twinExpandedAssets: ['s:FLOC-1'],
    });

    store.getState().actions.changeTwinScene('scene:b');

    expect(store.getState().navigationState).toEqual({ ...FIRST_PAGE_STATE, twinScene: 'scene:b' });
    expect(onChange).toHaveBeenCalledWith({ ...FIRST_PAGE_STATE, twinScene: 'scene:b' });
  });

  it('does not report a scene that did not change', () => {
    const store = makeStore({ twinScene: 'scene:a' });

    store.getState().actions.changeTwinScene('scene:a');

    expect(onChange).not.toHaveBeenCalled();
  });

  it('picks an asset of the 3D view and reports it', () => {
    const store = makeStore();

    store.getState().actions.changeTwinPick({ revisionId: 4, nodeId: 9 });

    expect(store.getState().navigationState).toMatchObject({ twinRevisionId: 4, twinNodeId: 9 });
    expect(onChange).toHaveBeenCalledWith({
      ...FIRST_PAGE_STATE,
      twinRevisionId: 4,
      twinNodeId: 9,
    });
  });

  it('clears the pick', () => {
    const store = makeStore({ twinRevisionId: 4, twinNodeId: 9 });

    store.getState().actions.changeTwinPick(null);

    expect(store.getState().navigationState).not.toHaveProperty('twinRevisionId');
    expect(store.getState().navigationState).not.toHaveProperty('twinNodeId');
  });

  it('does not report a pick that did not change', () => {
    const store = makeStore({ twinRevisionId: 4, twinNodeId: 9 });

    store.getState().actions.changeTwinPick({ revisionId: 4, nodeId: 9 });
    store.getState().actions.changeTwinPick({ revisionId: 4, nodeId: 9 });

    expect(onChange).not.toHaveBeenCalled();
  });

  it('expands an asset of the 3D asset tree and reports it', () => {
    const store = makeStore({ twinExpandedAssets: ['s:FLOC-1'] });

    store.getState().actions.toggleTwinAsset('s:FLOC-2');

    expect(store.getState().navigationState.twinExpandedAssets).toEqual(['s:FLOC-1', 's:FLOC-2']);
    expect(onChange).toHaveBeenCalledWith(
      expect.objectContaining({ twinExpandedAssets: ['s:FLOC-1', 's:FLOC-2'] }),
    );
  });

  it('collapses an expanded asset and leaves an empty tree state out', () => {
    const store = makeStore({ twinExpandedAssets: ['s:FLOC-1'] });

    store.getState().actions.toggleTwinAsset('s:FLOC-1');

    expect(store.getState().navigationState).not.toHaveProperty('twinExpandedAssets');
  });

  it('turns X-ray on and leaves the flag out when it is off', () => {
    const store = makeStore();

    store.getState().actions.changeTwinGhost(true);
    expect(store.getState().navigationState.isTwinGhost).toBe(true);

    store.getState().actions.changeTwinGhost(false);
    expect(store.getState().navigationState).not.toHaveProperty('isTwinGhost');
  });

  it('turns the 3D-only asset tree on and leaves the flag out when it is off', () => {
    const store = makeStore();

    store.getState().actions.changeTwinThreeDOnly(true);
    expect(store.getState().navigationState.isTwinThreeDOnly).toBe(true);

    store.getState().actions.changeTwinThreeDOnly(false);
    expect(store.getState().navigationState).not.toHaveProperty('isTwinThreeDOnly');
  });

  it('shows the P&ID canvas and leaves the choice out when the 3D view is back', () => {
    const store = makeStore();

    store.getState().actions.changeTwinCanvas(TwinCanvas.PID);
    expect(store.getState().navigationState.twinCanvas).toBe(TwinCanvas.PID);

    store.getState().actions.changeTwinCanvas(TwinCanvas.THREE_D);
    expect(store.getState().navigationState).not.toHaveProperty('twinCanvas');
  });

  it('adds P&IDs to the canvas once each, merging the pages of a P&ID already there', () => {
    const store = makeStore();

    store.getState().actions.addTwinCanvasDiagrams([CANVAS_PID_1]);
    store
      .getState()
      .actions.addTwinCanvasDiagrams([{ ...CANVAS_PID_1, pages: [3, 1] }, CANVAS_PID_2]);

    expect(store.getState().navigationState.twinCanvasDiagrams).toEqual([
      { ...CANVAS_PID_1, pages: [1, 2, 3] },
      CANVAS_PID_2,
    ]);
  });

  it('does not report adding P&IDs that are all on the canvas already', () => {
    const store = makeStore({ twinCanvasDiagrams: [CANVAS_PID_1] });

    store.getState().actions.addTwinCanvasDiagrams([CANVAS_PID_1]);
    store.getState().actions.addTwinCanvasDiagrams([]);

    expect(onChange).not.toHaveBeenCalled();
  });

  it('removes a P&ID from the canvas and leaves the list out once it is empty', () => {
    const store = makeStore({ twinCanvasDiagrams: [CANVAS_PID_1, CANVAS_PID_2] });

    store.getState().actions.removeTwinCanvasDiagram(CANVAS_PID_1);
    expect(store.getState().navigationState.twinCanvasDiagrams).toEqual([CANVAS_PID_2]);

    store.getState().actions.removeTwinCanvasDiagram(CANVAS_PID_2);
    expect(store.getState().navigationState).not.toHaveProperty('twinCanvasDiagrams');
  });

  it('clears the canvas', () => {
    const store = makeStore({ twinCanvasDiagrams: [CANVAS_PID_1, CANVAS_PID_2] });

    store.getState().actions.clearTwinCanvasDiagrams();

    expect(store.getState().navigationState).not.toHaveProperty('twinCanvasDiagrams');
  });

  it('does not report X-ray when it is already as asked', () => {
    const store = makeStore();

    store.getState().actions.changeTwinGhost(false);

    expect(onChange).not.toHaveBeenCalled();
  });

  it('shows an asset in 3D: opens the view, keeps it pending and clears the pick', () => {
    const store = makeStore({
      twinScene: 'scene:a',
      twinRevisionId: 4,
      twinNodeId: 9,
    });

    store.getState().actions.showAssetInThreeD(selectedAsset);

    const expected = {
      ...FIRST_PAGE_STATE,
      assetsView: AssetsView.THREE_D,
      twinScene: 'scene:a',
      threeDAsset: selectedAsset,
    };

    expect(store.getState().navigationState).toEqual(expected);
    expect(onChange).toHaveBeenCalledWith(expected);
  });

  it('closes the open asset and the list when an asset is shown in 3D', () => {
    const store = makeStore({ selectedAsset, assetsView: AssetsView.LIST });

    store.getState().actions.showAssetInThreeD({ space: 'asset-space', externalId: 'asset-2' });

    expect(store.getState().navigationState.selectedAsset).toBeNull();
    expect(store.getState().navigationState.assetsView).toBe(AssetsView.THREE_D);
  });

  it('picks the shown asset and stops waiting for it when it is found in the scene', () => {
    const store = makeStore({ threeDAsset: selectedAsset });

    store.getState().actions.resolveThreeDAsset({ revisionId: 4, nodeId: 9 });

    expect(store.getState().navigationState).toEqual({
      ...FIRST_PAGE_STATE,
      twinRevisionId: 4,
      twinNodeId: 9,
    });
  });

  it('stops waiting for the shown asset when it is not in the scene', () => {
    const store = makeStore({ threeDAsset: selectedAsset });

    store.getState().actions.resolveThreeDAsset(null);

    expect(store.getState().navigationState).toEqual({
      ...FIRST_PAGE_STATE,
    });
  });

  it('finds a register asset in 3D, keeping the register page and the scene', () => {
    const store = makeStore({
      assetsView: AssetsView.THREE_D,
      twinScene: 'scene:a',
      assetTableCursors: ['cursor-2'],
      twinRevisionId: 4,
      twinNodeId: 9,
      twinDiagram: { space: 'file-space', externalId: 'PID-1', page: 1 },
      timeseriesChart: { sig: 'ts:PI.1' },
    });

    store.getState().actions.findAssetInThreeD(selectedAsset);

    expect(store.getState().navigationState).toEqual({
      ...FIRST_PAGE_STATE,
      assetsView: AssetsView.THREE_D,
      twinScene: 'scene:a',
      assetTableCursors: ['cursor-2'],
      threeDAsset: selectedAsset,
    });
  });

  it('forgets the asset to show when the view changes', () => {
    const store = makeStore({ threeDAsset: selectedAsset });

    store.getState().actions.changeAssetsView(AssetsView.THREE_D);

    expect(store.getState().navigationState).not.toHaveProperty('threeDAsset');
  });
});

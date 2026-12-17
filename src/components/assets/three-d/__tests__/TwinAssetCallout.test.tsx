import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';

import { makeInstanceDetails } from '../../../../__mocks__/assets';
import { makeLimitedList } from '../../../../__mocks__/lists';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeTwinSceneAsset, PLATFORM_MODEL } from '../../../../__mocks__/threeD';
import {
  makeThreeDWrapper,
  THREE_D_TEST_NOW,
  type ThreeDTestOptions,
} from '../../../../__mocks__/ThreeDTestWrapper';
import { TwinAssetCallout } from '../TwinAssetCallout';

const ASSET = makeTwinSceneAsset({
  assetKey: 'space:7001',
  name: '27-PA-001',
  description: 'Seawater lift pump from the 3D model',
  metadata: [{ key: 'VENDOR', value: 'Framo' }],
  nodeId: 42,
  treeIndex: 900,
  subtreeSize: 120,
  mappedNodeCount: 2,
  revisionId: PLATFORM_MODEL.revisionId,
});

const PASSPORT_ASSET = { space: 'space', externalId: '7001' };
const MODEL_DETAILS = makeInstanceDetails({
  ...PASSPORT_ASSET,
  properties: [
    { identifier: 'name', label: 'Name', value: 'Seawater Lift Pump A' },
    { identifier: 'description', label: 'Description', value: 'Lifts seawater to the coolers' },
    { identifier: 'plantName', label: 'Plant', value: 'North Plant' },
    { identifier: 'flocStatus', label: 'Status', value: 'Running' },
    { identifier: 'abcIndicatorName', label: 'Criticality', value: 'High' },
  ],
});
const FOUND = { findPassportAsset: () => Promise.resolve(PASSPORT_ASSET) };

describe(TwinAssetCallout.name, () => {
  it('shows the basic details of the asset from the data model', async () => {
    renderCallout({ lookup: FOUND });

    const card = screen.getByRole('group', { name: 'CDF asset 27-PA-001' });

    expect(
      await within(card).findByRole('heading', { name: 'Seawater Lift Pump A' }),
    ).toBeVisible();
    expect(within(card).getByText('Lifts seawater to the coolers')).toBeInTheDocument();
    expect(within(card).getByText('Running')).toBeInTheDocument();
    expect(within(card).getByText('High')).toBeInTheDocument();
    expect(within(card).getByText('Functional location')).toBeInTheDocument();
    expect(within(card).getByText('7001')).toBeInTheDocument();
    expect(within(card).getByText('North Plant')).toBeInTheDocument();
  });

  it('leaves out the properties of the 3D model', async () => {
    renderCallout({ lookup: FOUND });

    await screen.findByText('North Plant');

    expect(screen.queryByText('Seawater lift pump from the 3D model')).not.toBeInTheDocument();
    expect(screen.queryByText('VENDOR')).not.toBeInTheDocument();
    expect(screen.queryByText('Mapped parts')).not.toBeInTheDocument();
    expect(screen.queryByText('Size')).not.toBeInTheDocument();
  });

  it('says it is loading the details while it reads them', async () => {
    renderCallout({
      lookup: FOUND,
      details: { getAssetDetails: () => new Promise(() => undefined) },
    });

    expect(await screen.findByText('Loading asset details…')).toBeVisible();
  });

  it('shows why the details could not be read, and retries them', async () => {
    const getAssetDetails = vi
      .fn()
      .mockRejectedValueOnce(new Error('403 Forbidden'))
      .mockResolvedValue(MODEL_DETAILS);

    renderCallout({ lookup: FOUND, details: { getAssetDetails } });
    const region = screen.getByRole('region', { name: 'Asset details' });

    expect(await within(region).findByText('Reason: 403 Forbidden')).toBeVisible();
    await userEvent.click(within(region).getByRole('button', { name: 'Retry' }));

    expect(await screen.findByText('North Plant')).toBeInTheDocument();
  });

  it('keeps the name from the scene, with a generic description, outside the register', async () => {
    renderCallout();

    expect(await screen.findByText('This asset is not in the asset register.')).toBeVisible();
    expect(screen.getByRole('heading', { name: '27-PA-001' })).toBeInTheDocument();
    expect(screen.getByText('CDF asset')).toBeInTheDocument();
  });

  it('keeps the details scrollable from the keyboard', () => {
    renderCallout();

    expect(screen.getByRole('region', { name: 'Asset details' })).toHaveAttribute('tabindex', '0');
  });

  it('closes from its close button', async () => {
    const onClose = vi.fn();

    renderCallout({ onClose });
    await userEvent.click(screen.getByRole('button', { name: 'Close' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('has no close button without a handler', () => {
    renderCallout();

    expect(screen.queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('ends with See more details, which opens the asset in the register', async () => {
    const store = makeNavigationStore();

    renderCallout({
      lookup: { findPassportAsset: vi.fn(() => Promise.resolve(PASSPORT_ASSET)) },
      store,
    });
    const button = await screen.findByRole('button', { name: 'See more details' });

    await waitFor(() => expect(button).toBeEnabled());
    await userEvent.click(button);

    expect(store.getState().navigationState.selectedAsset).toEqual(PASSPORT_ASSET);
  });

  describe('Show in P&ID', () => {
    const DIAGRAM = {
      key: 'files:PID-1',
      file: { space: 'files', externalId: 'PID-1' },
      name: 'P&ID 1',
      pages: [2],
    };

    it('is disabled, with the reason, while no P&ID shows the asset', async () => {
      renderCallout();

      const button = screen.getByRole('button', { name: 'Show in P&ID' });

      await waitFor(() =>
        expect(button).toHaveAccessibleDescription('This asset is not on any P&ID.'),
      );
      expect(button).toBeDisabled();
    });

    it('opens the P&ID of the picked asset on its page', async () => {
      // Arrange
      const user = userEvent.setup();
      const store = makeNavigationStore();
      const findAssetDiagrams = vi.fn(() => Promise.resolve([DIAGRAM]));

      renderCallout({ store, diagramRepository: { findAssetDiagrams } });
      const button = screen.getByRole('button', { name: 'Show in P&ID' });

      await waitFor(() => expect(button).toBeEnabled());

      // Act
      await user.click(button);

      // Assert
      expect(await screen.findByRole('dialog', { name: 'P&ID 1' })).toBeInTheDocument();
      expect(store.getState().navigationState.twinDiagram).toEqual({ ...DIAGRAM.file, page: 2 });
      expect(findAssetDiagrams).toHaveBeenCalledWith([PASSPORT_ASSET]);
    });

    it('takes half the footer next to Create case, and the whole row without it', async () => {
      const { unmount } = renderCallout({
        lookup: { findPassportAsset: () => Promise.resolve(PASSPORT_ASSET) },
      });

      await screen.findByRole('button', { name: 'Create case' });
      expect(screen.getByRole('button', { name: 'Show in P&ID' }).parentElement).not.toHaveClass(
        'col-span-2',
      );
      expect(screen.getByRole('button', { name: 'See more details' })).toHaveClass('col-span-2');
      unmount();

      renderCallout();
      expect(screen.getByRole('button', { name: 'Show in P&ID' }).parentElement).toHaveClass(
        'col-span-2',
      );
    });
  });

  it('says so, and cannot open details, when the asset is not in the register', async () => {
    renderCallout();

    expect(await screen.findByText('This asset is not in the asset register.')).toBeVisible();
    expect(screen.getByRole('button', { name: 'See more details' })).toBeDisabled();
    expect(screen.queryByRole('region', { name: 'Time series' })).not.toBeInTheDocument();
  });

  it('says it is looking the asset up while it waits', () => {
    renderCallout({
      lookup: { findPassportAsset: vi.fn(() => new Promise<null>(() => undefined)) },
    });

    expect(screen.getByText('Looking up the asset in the register…')).toBeVisible();
    expect(screen.getByRole('button', { name: 'See more details' })).toBeDisabled();
  });

  it('shows the reason a lookup failed', async () => {
    const findPassportAsset = vi.fn(() =>
      Promise.reject(new Error('The Asset view was not found in the Asset_Passport data model.')),
    );

    renderCallout({ lookup: { findPassportAsset } });

    expect(
      await screen.findByText(
        'Reason: The Asset view was not found in the Asset_Passport data model.',
      ),
    ).toBeInTheDocument();
  });

  it('offers to retry a failed lookup', async () => {
    const findPassportAsset = vi
      .fn()
      .mockRejectedValueOnce(new Error('403 Forbidden'))
      .mockResolvedValue(PASSPORT_ASSET);

    renderCallout({ lookup: { findPassportAsset } });
    await userEvent.click(await screen.findByRole('button', { name: 'Retry' }));

    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'See more details' })).toBeEnabled(),
    );
  });

  describe('time series', () => {
    it('lists the series of the asset with the latest value, unit, age and trend', async () => {
      renderCallout({
        lookup: { findPassportAsset: vi.fn(() => Promise.resolve(PASSPORT_ASSET)) },
        series: [makeSeries('PI.1', 'Discharge pressure', 'bar')],
        trends: [
          {
            space: 'ts',
            externalId: 'PI.1',
            points: [
              { timestamp: THREE_D_TEST_NOW - 3_600_000, value: 6.5 },
              { timestamp: THREE_D_TEST_NOW - 600_000, value: 7.25 },
            ],
          },
        ],
      });

      const section = await screen.findByRole('region', { name: 'Time series' });

      expect(await within(section).findByText('7.25')).toBeInTheDocument();
      expect(within(section).getByText('Discharge pressure')).toBeInTheDocument();
      expect(within(section).getByText('bar')).toBeInTheDocument();
      expect(within(section).getByText('10 min ago')).toBeInTheDocument();
      expect(within(section).getByText('30-minute averages over the last 24 hours')).toBeVisible();
    });

    it('shows a dash and a note for a series with no data in the last 24 hours', async () => {
      renderCallout({
        lookup: { findPassportAsset: vi.fn(() => Promise.resolve(PASSPORT_ASSET)) },
        series: [makeSeries('PI.1', 'Discharge pressure', 'bar')],
        trends: [{ space: 'ts', externalId: 'PI.1', points: [] }],
      });

      expect(await screen.findByText('No data in the last 24 hours')).toBeInTheDocument();
      expect(screen.getByText('—')).toBeInTheDocument();
    });

    it('says when the asset has no time series', async () => {
      renderCallout({
        lookup: { findPassportAsset: vi.fn(() => Promise.resolve(PASSPORT_ASSET)) },
      });

      expect(await screen.findByText('No time series linked')).toBeInTheDocument();
    });

    it('says it is loading the time series', async () => {
      renderCallout({
        lookup: { findPassportAsset: vi.fn(() => Promise.resolve(PASSPORT_ASSET)) },
        timeseriesService: { listAssetTimeseries: () => new Promise(() => undefined) },
      });

      const section = await screen.findByRole('region', { name: 'Time series' });

      expect(within(section).getByRole('status')).toHaveTextContent('Loading time series…');
    });

    it('says when the time series could not be loaded and retries', async () => {
      const listAssetTimeseries = vi
        .fn()
        .mockRejectedValueOnce(new Error('boom'))
        .mockResolvedValue(makeLimitedList([makeSeries('PI.1', 'Discharge pressure', 'bar')]));

      renderCallout({
        lookup: { findPassportAsset: vi.fn(() => Promise.resolve(PASSPORT_ASSET)) },
        timeseriesService: { listAssetTimeseries },
      });

      const section = await screen.findByRole('region', { name: 'Time series' });

      expect(
        await within(section).findByText('The time series could not be loaded.'),
      ).toBeVisible();
      expect(within(section).getByText('Reason: boom')).toBeVisible();

      await userEvent.click(within(section).getByRole('button', { name: 'Retry' }));

      expect(await within(section).findByText('Discharge pressure')).toBeInTheDocument();
    });

    it('opens a numeric series in the trend chart when it is clicked', async () => {
      const store = makeNavigationStore({ twinRevisionId: 111, twinNodeId: 61 });

      renderCallout({
        store,
        lookup: { findPassportAsset: vi.fn(() => Promise.resolve(PASSPORT_ASSET)) },
        series: [makeSeries('PI.1', 'Discharge pressure', 'bar')],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Open Discharge pressure in the trend chart' }),
      );

      expect(store.getState().navigationState.timeseriesChart).toEqual(
        expect.objectContaining({ sig: 'ts:PI.1', title: 'Discharge pressure' }),
      );
    });

    it('offers to create a case from the trend chart of the asset', async () => {
      renderCallout({
        store: makeNavigationStore({ twinRevisionId: 111, twinNodeId: 61 }),
        lookup: { findPassportAsset: vi.fn(() => Promise.resolve(PASSPORT_ASSET)) },
        series: [makeSeries('PI.1', 'Discharge pressure', 'bar')],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Open Discharge pressure in the trend chart' }),
      );

      const chart = await screen.findByRole('dialog', { name: 'Discharge pressure chart' });

      expect(await within(chart).findByRole('button', { name: 'Create case' })).toBeEnabled();
    });

    it('offers to create a case from the callout with the numeric series of the asset', async () => {
      renderCallout({
        lookup: { findPassportAsset: vi.fn(() => Promise.resolve(PASSPORT_ASSET)) },
        series: [
          makeSeries('PI.1', 'Discharge pressure', 'bar'),
          makeSeries('PI.2', 'Running status', '', 'string'),
        ],
      });

      await userEvent.click(await screen.findByRole('button', { name: 'Create case' }));

      const dialog = await screen.findByRole('dialog', { name: 'Create case' });

      const picker = within(dialog).getByRole('combobox', { name: /time series/i });

      expect(picker).toHaveTextContent('Discharge pressure');
      expect(picker).not.toHaveTextContent('Running status');
    });

    it('does not offer a case for an asset that is not in the register', async () => {
      renderCallout();

      expect(await screen.findByText('This asset is not in the asset register.')).toBeVisible();
      expect(screen.queryByRole('button', { name: 'Create case' })).not.toBeInTheDocument();
    });

    it('does not offer the trend chart for a series that is not numeric', async () => {
      renderCallout({
        lookup: { findPassportAsset: vi.fn(() => Promise.resolve(PASSPORT_ASSET)) },
        series: [makeSeries('PI.2', 'Running status', '', 'string')],
      });

      expect(await screen.findByText('Running status')).toBeInTheDocument();
      expect(screen.queryByRole('button', { name: /trend chart/ })).not.toBeInTheDocument();
    });

    it('points to the asset page when the asset has more series than the first four', async () => {
      renderCallout({
        lookup: { findPassportAsset: vi.fn(() => Promise.resolve(PASSPORT_ASSET)) },
        timeseriesService: {
          listAssetTimeseries: vi.fn(() =>
            Promise.resolve(
              makeLimitedList([makeSeries('PI.1', 'Discharge pressure', 'bar')], true),
            ),
          ),
        },
      });

      expect(await screen.findByText('More time series are on the asset page.')).toBeVisible();
    });
  });
});

type CalloutOptions = {
  asset?: typeof ASSET;
  details?: ThreeDTestOptions['assetDetailsService'];
  onClose?: () => void;
  lookup?: ThreeDTestOptions['passportAssetLookup'];
  series?: ReturnType<typeof makeSeries>[];
  trends?: { space: string; externalId: string; points: { timestamp: number; value: number }[] }[];
  timeseriesService?: ThreeDTestOptions['timeseriesService'];
  diagramRepository?: ThreeDTestOptions['diagramRepository'];
  store?: ReturnType<typeof makeNavigationStore>;
};

function renderCallout({
  asset = ASSET,
  details = { getAssetDetails: () => Promise.resolve(MODEL_DETAILS) },
  onClose,
  lookup,
  series = [],
  trends = [],
  timeseriesService,
  diagramRepository,
  store = makeNavigationStore(),
}: CalloutOptions = {}) {
  const wrapper = makeThreeDWrapper({
    store,
    diagramRepository,
    assetDetailsService: details,
    passportAssetLookup: lookup,
    timeseriesService: timeseriesService ?? {
      listAssetTimeseries: vi.fn(() => Promise.resolve(makeLimitedList(series))),
    },
    timeseriesClient: { project: 'p', getTrends: vi.fn(() => Promise.resolve(trends)) },
  });

  return render(<TwinAssetCallout asset={asset} onClose={onClose} />, { wrapper });
}

function makeSeries(externalId: string, name: string, unit: string, type = 'numeric') {
  return makeInstanceDetails({
    space: 'ts',
    externalId,
    properties: [
      { identifier: 'name', label: 'Name', value: name },
      { identifier: 'engunits', label: 'Engineering units', value: unit },
      { identifier: 'type', label: 'Type', value: type },
    ],
  });
}

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeInstanceDetails } from '../../../../__mocks__/assets';
import { makeAssetCase } from '../../../../__mocks__/cases';
import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeLimitedList } from '../../../../__mocks__/lists';
import { makeNavigationStore } from '../../../../__mocks__/navigation';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import {
  CASES_EMPTY_TITLE,
  CASES_ERROR_TITLE,
  CASES_LOADING_MESSAGE,
  SHOW_MORE_CASES_LABEL,
} from '../../../../constants/cases';
import { UseAssetCasesContext } from '../../../../hooks/assets/cases/useAssetCases';
import { UseAssetTimeseriesContext } from '../../../../hooks/assets/timeseries/useAssetTimeseries';
import { AssetClientContext } from '../../../../hooks/assets/useAssetClient';
import { NavigationStoreContext } from '../../../../hooks/general/useNavigationState';
import type { AssetCaseService } from '../../../../services/assets/cases/assetCase';
import type { AssetTimeseriesService } from '../../../../services/assets/timeseries/assetTimeseries';
import type { AssetCase } from '../../../../types/case';
import type { LimitedList } from '../../../../types/list';
import { AssetCases } from '../AssetCases';

const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };

describe(AssetCases.name, () => {
  const client = makeMockClient();
  let caseService: Pick<AssetCaseService, 'listAssetCases'>;
  let timeseriesService: Pick<AssetTimeseriesService, 'listAssetTimeseries'>;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    caseService = {
      listAssetCases: vi.fn(() => Promise.resolve(makeLimitedList([makeAssetCase()]))),
    };
    timeseriesService = {
      listAssetTimeseries: vi.fn(() =>
        Promise.resolve(
          makeLimitedList([
            makeInstanceDetails({
              space: 'sp-asset-passport-data',
              externalId: 'PI.1',
              properties: [{ identifier: 'name', label: 'Name', value: 'Discharge pressure' }],
            }),
          ]),
        ),
      ),
    };
    const QueryWrapper = makeQueryClientWrapper();
    const store = makeNavigationStore({ selectedAsset: assetIdentifier });

    wrapper = ({ children }) => (
      <UseAssetCasesContext.Provider value={{ createAssetCaseService: () => caseService }}>
        <UseAssetTimeseriesContext.Provider
          value={{ createAssetTimeseriesService: () => timeseriesService }}
        >
          <QueryWrapper>
            <AssetClientContext.Provider value={client}>
              <NavigationStoreContext.Provider value={store}>
                {children}
              </NavigationStoreContext.Provider>
            </AssetClientContext.Provider>
          </QueryWrapper>
        </UseAssetTimeseriesContext.Provider>
      </UseAssetCasesContext.Provider>
    );
  });

  it('shows a loading notice while the cases load', () => {
    caseService.listAssetCases = vi.fn(() => new Promise<LimitedList<AssetCase>>(() => undefined));

    render(<AssetCases />, { wrapper });

    expect(screen.getByText(CASES_LOADING_MESSAGE)).toBeInTheDocument();
  });

  it('shows each case with its status, assignee, range, series and description', async () => {
    render(<AssetCases />, { wrapper });

    const card = await screen.findByRole('article', { name: 'Discharge pressure spike' });

    expect(within(card).getByText('Open')).toBeInTheDocument();
    expect(within(card).getByText('Kim Lee')).toBeInTheDocument();
    expect(
      within(card).getByText('1 Nov 2026, 00:00 UTC – 2 Nov 2026, 00:00 UTC'),
    ).toBeInTheDocument();
    expect(await within(card).findByText('Discharge pressure')).toBeInTheDocument();
    expect(
      within(card).getByText('Pressure went over the OWE high limit twice.'),
    ).toBeInTheDocument();
    expect(within(card).getByText('Sam Operator · 13 Nov 2026')).toBeInTheDocument();
  });

  it('says there are no cases when the asset has none', async () => {
    caseService.listAssetCases = vi.fn(() => Promise.resolve(makeLimitedList([])));

    render(<AssetCases />, { wrapper });

    expect(await screen.findByText(CASES_EMPTY_TITLE)).toBeInTheDocument();
  });

  it('offers a retry when the cases cannot be loaded', async () => {
    caseService.listAssetCases = vi.fn(() => Promise.reject(new Error('Forbidden')));

    render(<AssetCases />, { wrapper });

    expect(await screen.findByText(CASES_ERROR_TITLE)).toBeInTheDocument();
    expect(screen.getByText(/Forbidden/)).toBeInTheDocument();
  });

  it('reads more cases when the user asks for more', async () => {
    caseService.listAssetCases = vi.fn(() =>
      Promise.resolve(makeLimitedList([makeAssetCase()], true)),
    );
    render(<AssetCases />, { wrapper });

    await userEvent.click(await screen.findByRole('button', { name: SHOW_MORE_CASES_LABEL }));

    expect(caseService.listAssetCases).toHaveBeenLastCalledWith(assetIdentifier, 200);
  });
});

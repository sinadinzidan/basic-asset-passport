import { ChartRange, createChartConfiguration } from '@flows/trend-chart';
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeInstanceDetails } from '../../../../__mocks__/assets';
import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import { CASE_SAVE_ERROR_TITLE } from '../../../../constants/cases';
import { UseAddAssetCaseContext } from '../../../../hooks/assets/cases/useAddAssetCase';
import { AssetClientContext } from '../../../../hooks/assets/useAssetClient';
import { SuccessToastContext } from '../../../../hooks/general/useSuccessToast';
import type { AssetCaseService } from '../../../../services/assets/cases/assetCase';
import { CreateCaseAction } from '../CreateCaseAction';

const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };
const series = [
  makeInstanceDetails({
    space: 'ts-space',
    externalId: 'PI.1',
    properties: [{ identifier: 'name', label: 'Name', value: 'Discharge pressure' }],
  }),
];
const SUBMIT_TYPE = 'submit';
const RANGE_START = Date.parse('2026-11-01T00:00:00.000Z');
const RANGE_END = Date.parse('2026-11-02T00:00:00.000Z');
const configuration = createChartConfiguration(['ts-space:PI.1'], {
  range: ChartRange.CUSTOM,
  window: { start: RANGE_START, end: RANGE_END },
});

describe(CreateCaseAction.name, () => {
  const client = makeMockClient();
  let caseService: Pick<AssetCaseService, 'createAssetCase'>;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    caseService = { createAssetCase: vi.fn(() => Promise.resolve()) };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UseAddAssetCaseContext.Provider value={{ createAssetCaseService: () => caseService }}>
        <QueryWrapper>
          <SuccessToastContext.Provider value={vi.fn()}>
            <AssetClientContext.Provider value={client}>{children}</AssetClientContext.Provider>
          </SuccessToastContext.Provider>
        </QueryWrapper>
      </UseAddAssetCaseContext.Provider>
    );
  });

  it('shows the series and range the case will reference', async () => {
    renderAction();

    await userEvent.click(screen.getByRole('button', { name: 'Create case' }));

    const dialog = await screen.findByRole('dialog', { name: 'Create case' });

    expect(dialog).toHaveTextContent('Discharge pressure');
    expect(dialog).toHaveTextContent('1 Nov 2026, 00:00 UTC – 2 Nov 2026, 00:00 UTC');
  });

  it('cannot create a case until it has a title and an assignee', async () => {
    renderAction();
    await userEvent.click(screen.getByRole('button', { name: 'Create case' }));
    const submit = await findSubmit();

    expect(submit).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/title/i), 'Pressure spike');
    expect(submit).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/assign to/i), 'Kim Lee');
    expect(submit).toBeEnabled();
  });

  it('creates the case and closes the form', async () => {
    // Arrange
    renderAction();
    await userEvent.click(screen.getByRole('button', { name: 'Create case' }));
    await userEvent.type(await screen.findByLabelText(/title/i), 'Pressure spike');
    await userEvent.type(screen.getByLabelText(/assign to/i), 'Kim Lee');
    await userEvent.type(screen.getByLabelText(/description/i), 'Twice over the limit');

    // Act
    await userEvent.click(await findSubmit());

    // Assert
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(caseService.createAssetCase).toHaveBeenCalledWith(assetIdentifier, {
      title: 'Pressure spike',
      assignee: 'Kim Lee',
      description: 'Twice over the limit',
      timeseries: [{ space: 'ts-space', externalId: 'PI.1' }],
      rangeStart: RANGE_START,
      rangeEnd: RANGE_END,
    });
  });

  it('keeps the form open and shows why when the case cannot be saved', async () => {
    // Arrange
    vi.mocked(caseService.createAssetCase).mockRejectedValue(new Error('Forbidden'));
    renderAction();
    await userEvent.click(screen.getByRole('button', { name: 'Create case' }));
    await userEvent.type(await screen.findByLabelText(/title/i), 'Pressure spike');
    await userEvent.type(screen.getByLabelText(/assign to/i), 'Kim Lee');

    // Act
    await userEvent.click(await findSubmit());

    // Assert
    expect(await screen.findByText(CASE_SAVE_ERROR_TITLE)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent('Forbidden');
  });

  it('is disabled when the chart shows no series', () => {
    render(
      <CreateCaseAction
        assetIdentifier={assetIdentifier}
        series={series}
        configuration={{ ...configuration, series: [] }}
        nowMs={RANGE_END}
      />,
      { wrapper },
    );

    expect(screen.getByRole('button', { name: 'Create case' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Create case' })).toHaveAccessibleDescription(
      'Show at least one series in the chart to create a case.',
    );
  });

  function renderAction() {
    return render(
      <CreateCaseAction
        assetIdentifier={assetIdentifier}
        series={series}
        configuration={configuration}
        nowMs={RANGE_END}
      />,
      { wrapper },
    );
  }
});

async function findSubmit(): Promise<HTMLElement> {
  const buttons = await screen.findAllByRole('button', { name: 'Create case' });
  const submit = buttons.find((button) => button.getAttribute('type') === SUBMIT_TYPE);

  if (!submit) throw new Error('No submit button');

  return submit;
}

import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeInstanceDetails } from '../../../../__mocks__/assets';
import { makeMockClient } from '../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../__mocks__/QueryClientWrapper';
import { CASE_SAVE_ERROR_TITLE } from '../../../../constants/cases';
import { UseAddAssetCaseContext } from '../../../../hooks/assets/cases/useAddAssetCase';
import { UseCalloutCaseViewModelContext } from '../../../../hooks/assets/cases/view-models/useCalloutCaseViewModel';
import { AssetClientContext } from '../../../../hooks/assets/useAssetClient';
import { SuccessToastContext } from '../../../../hooks/general/useSuccessToast';
import type { AssetCaseService } from '../../../../services/assets/cases/assetCase';
import { CreateCalloutCaseAction } from '../CreateCalloutCaseAction';

const SUBMIT_TYPE = 'submit';
const NOW_MS = Date.parse('2026-12-15T08:00:00.000Z');
const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };
const series = [makeSeries('PI.1', 'Discharge pressure'), makeSeries('PI.2', 'Flow')];

describe(CreateCalloutCaseAction.name, () => {
  const client = makeMockClient();
  let caseService: Pick<AssetCaseService, 'createAssetCase'>;
  let wrapper: ComponentType<{ children: ReactNode }>;

  beforeEach(() => {
    caseService = { createAssetCase: vi.fn(() => Promise.resolve()) };
    const QueryWrapper = makeQueryClientWrapper();

    wrapper = ({ children }) => (
      <UseCalloutCaseViewModelContext.Provider value={{ now: () => NOW_MS }}>
        <UseAddAssetCaseContext.Provider value={{ createAssetCaseService: () => caseService }}>
          <QueryWrapper>
            <SuccessToastContext.Provider value={vi.fn()}>
              <AssetClientContext.Provider value={client}>{children}</AssetClientContext.Provider>
            </SuccessToastContext.Provider>
          </QueryWrapper>
        </UseAddAssetCaseContext.Provider>
      </UseCalloutCaseViewModelContext.Provider>
    );
  });

  it('opens with every series picked and the last 24 hours', async () => {
    await openForm();

    const dialog = screen.getByRole('dialog', { name: 'Create case' });

    expect(within(dialog).getByRole('combobox', { name: /time series/i })).toHaveTextContent(
      'Discharge pressure, Flow',
    );
    expect(within(dialog).getByRole('group', { name: /time range/i })).toHaveTextContent(
      /14 Dec 2026 08:00.*15 Dec 2026 08:00/,
    );
    expect(within(dialog).queryByRole('alert')).not.toBeInTheDocument();
  });

  it('creates the case with the picked series, the range and the assignee', async () => {
    // Arrange
    const user = userEvent.setup();

    await openForm(user);
    await user.click(screen.getByRole('combobox', { name: /time series/i }));
    await user.click(await screen.findByRole('option', { name: 'Discharge pressure' }));
    await user.keyboard('{Escape}');
    await user.type(screen.getByLabelText(/title/i), 'Flow drop');
    await user.type(screen.getByLabelText(/assign to/i), 'Kim Lee');

    // Act
    await user.click(findSubmit());

    // Assert
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
    expect(caseService.createAssetCase).toHaveBeenCalledWith(assetIdentifier, {
      title: 'Flow drop',
      description: '',
      assignee: 'Kim Lee',
      timeseries: [{ space: 'ts-space', externalId: 'PI.2' }],
      rangeStart: Date.parse('2026-12-14T08:00:00.000Z'),
      rangeEnd: NOW_MS,
    });
  });

  it('cannot create a case with no series picked', async () => {
    const user = userEvent.setup();

    await openForm(user);
    await user.type(screen.getByLabelText(/title/i), 'Flow drop');
    await user.type(screen.getByLabelText(/assign to/i), 'Kim Lee');

    await user.click(screen.getByRole('combobox', { name: /time series/i }));
    await user.click(await screen.findByRole('option', { name: 'Discharge pressure' }));
    await user.click(screen.getByRole('option', { name: 'Flow' }));
    await user.keyboard('{Escape}');

    expect(screen.getByRole('combobox', { name: /time series/i })).toHaveTextContent(
      'Pick the time series',
    );
    expect(findSubmit()).toBeDisabled();
  });

  it('keeps the form open and shows why when the case cannot be saved', async () => {
    vi.mocked(caseService.createAssetCase).mockRejectedValue(new Error('Forbidden'));
    const user = userEvent.setup();

    await openForm(user);
    await user.type(screen.getByLabelText(/title/i), 'Flow drop');
    await user.type(screen.getByLabelText(/assign to/i), 'Kim Lee');

    await user.click(findSubmit());

    expect(await screen.findByText(CASE_SAVE_ERROR_TITLE)).toBeInTheDocument();
    expect(screen.getByRole('dialog')).toHaveTextContent('Forbidden');
  });

  it('is disabled when the asset has no numeric series', () => {
    render(<CreateCalloutCaseAction assetIdentifier={assetIdentifier} series={[]} />, {
      wrapper,
    });

    expect(screen.getByRole('button', { name: 'Create case' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Create case' })).toHaveAccessibleDescription(
      'This asset has no numeric time series to raise a case on.',
    );
  });

  async function openForm(user = userEvent.setup()) {
    render(<CreateCalloutCaseAction assetIdentifier={assetIdentifier} series={series} />, {
      wrapper,
    });
    await user.click(screen.getByRole('button', { name: 'Create case' }));
    await screen.findByRole('dialog', { name: 'Create case' });
  }
});

function findSubmit(): HTMLElement {
  const submit = screen
    .getAllByRole('button', { name: 'Create case' })
    .find((button) => button.getAttribute('type') === SUBMIT_TYPE);

  if (!submit) throw new Error('No submit button');

  return submit;
}

function makeSeries(externalId: string, name: string) {
  return makeInstanceDetails({
    space: 'ts-space',
    externalId,
    properties: [{ identifier: 'name', label: 'Name', value: name }],
  });
}

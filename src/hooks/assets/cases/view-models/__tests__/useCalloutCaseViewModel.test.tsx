import { act, renderHook, waitFor } from '@testing-library/react';
import type { ComponentType, ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { makeInstanceDetails } from '../../../../../__mocks__/assets';
import { makeMockClient } from '../../../../../__mocks__/cogniteClient';
import { makeQueryClientWrapper } from '../../../../../__mocks__/QueryClientWrapper';
import { CaseRangePreset } from '../../../../../enums/caseRangePreset';
import type { AssetCaseService } from '../../../../../services/assets/cases/assetCase';
import type { CalloutCaseDraft } from '../../../../../types/calloutCaseDraft';
import { SuccessToastContext } from '../../../../general/useSuccessToast';
import { AssetClientContext } from '../../../useAssetClient';
import { UseAddAssetCaseContext } from '../../useAddAssetCase';
import {
  useCalloutCaseViewModel,
  UseCalloutCaseViewModelContext,
} from '../useCalloutCaseViewModel';

const assetIdentifier = { space: 'asset-space', externalId: 'FLOC-1' };
const NOW_MS = Date.parse('2026-12-15T08:00:00.000Z');
const pressure = makeSeries('PI.1', 'Discharge pressure');
const flow = makeSeries('PI.2', 'Flow');

describe(useCalloutCaseViewModel.name, () => {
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

  it('offers the given series by name', () => {
    const { result } = renderViewModel();

    expect(result.current.seriesOptions).toEqual([
      { key: 'ts-space:PI.1', name: 'Discharge pressure' },
      { key: 'ts-space:PI.2', name: 'Flow' },
    ]);
    expect(result.current.hasSeries).toBe(true);
  });

  it('has no series to offer without numeric series', () => {
    const { result } = renderHook(() => useCalloutCaseViewModel(assetIdentifier, []), {
      wrapper,
    });

    expect(result.current.hasSeries).toBe(false);
  });

  it('starts a draft with every series picked and the last 24 hours', () => {
    const { result } = renderViewModel();

    expect(result.current.createDraft()).toEqual({
      title: '',
      description: '',
      assignee: '',
      seriesKeys: ['ts-space:PI.1', 'ts-space:PI.2'],
      rangeStart: Date.parse('2026-12-14T08:00:00.000Z'),
      rangeEnd: NOW_MS,
    });
  });

  it('offers the last 24 hours, 7 days and 30 days, up to now, as shortcuts', () => {
    const { result } = renderViewModel();

    expect(result.current.getShortcuts()).toEqual([
      {
        id: CaseRangePreset.LAST_DAY,
        label: 'Last 24 hours',
        rangeStart: Date.parse('2026-12-14T08:00:00.000Z'),
        rangeEnd: NOW_MS,
      },
      {
        id: CaseRangePreset.LAST_WEEK,
        label: 'Last 7 days',
        rangeStart: Date.parse('2026-12-08T08:00:00.000Z'),
        rangeEnd: NOW_MS,
      },
      {
        id: CaseRangePreset.LAST_MONTH,
        label: 'Last 30 days',
        rangeStart: Date.parse('2026-11-15T08:00:00.000Z'),
        rangeEnd: NOW_MS,
      },
    ]);
  });

  it('refuses a range that does not end after it starts', () => {
    const { result } = renderViewModel();
    const draft = {
      ...makeDraft(result.current.createDraft()),
      rangeStart: Date.parse('2026-11-01T00:00:00.000Z'),
      rangeEnd: Date.parse('2026-11-02T06:30:00.000Z'),
    };

    expect(result.current.hasValidRange(draft)).toBe(true);
    expect(result.current.hasValidRange({ ...draft, rangeEnd: draft.rangeStart })).toBe(false);
    expect(result.current.canSave({ ...draft, rangeEnd: draft.rangeStart })).toBe(false);
  });

  it('cannot save without a picked series, a title or an assignee', () => {
    const { result } = renderViewModel();
    const draft = makeDraft(result.current.createDraft());

    expect(result.current.canSave(draft)).toBe(true);
    expect(result.current.canSave({ ...draft, seriesKeys: [] })).toBe(false);
    expect(result.current.canSave({ ...draft, title: '' })).toBe(false);
    expect(result.current.canSave({ ...draft, assignee: ' ' })).toBe(false);
  });

  it('creates the case with the picked series and the chosen range', async () => {
    // Arrange
    const onSaved = vi.fn();
    const { result } = renderViewModel();
    const draft = {
      ...makeDraft(result.current.createDraft()),
      seriesKeys: ['ts-space:PI.2'],
      rangeStart: Date.parse('2026-12-08T08:00:00.000Z'),
    };

    // Act
    act(() => result.current.save(draft, onSaved));

    // Assert
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(caseService.createAssetCase).toHaveBeenCalledWith(assetIdentifier, {
      title: 'Flow drop',
      description: '',
      assignee: 'Kim Lee',
      timeseries: [{ space: 'ts-space', externalId: 'PI.2' }],
      rangeStart: Date.parse('2026-12-08T08:00:00.000Z'),
      rangeEnd: NOW_MS,
    });
  });

  it('reports a failed save', async () => {
    vi.mocked(caseService.createAssetCase).mockRejectedValue(new Error('Forbidden'));
    const onSaved = vi.fn();
    const { result } = renderViewModel();

    act(() => result.current.save(makeDraft(result.current.createDraft()), onSaved));

    await waitFor(() => expect(result.current.saveErrorMessage).toBe('Forbidden'));
    expect(onSaved).not.toHaveBeenCalled();
  });

  function renderViewModel() {
    return renderHook(() => useCalloutCaseViewModel(assetIdentifier, [pressure, flow]), {
      wrapper,
    });
  }
});

function makeDraft(base: CalloutCaseDraft): CalloutCaseDraft {
  return { ...base, title: 'Flow drop', assignee: 'Kim Lee' };
}

function makeSeries(externalId: string, name: string) {
  return makeInstanceDetails({
    space: 'ts-space',
    externalId,
    properties: [{ identifier: 'name', label: 'Name', value: name }],
  });
}

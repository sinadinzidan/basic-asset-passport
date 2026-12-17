import { createContext, useContext } from 'react';

import { CASE_RANGE_DURATION_MS } from '../../../../constants/cases';
import { CASE_RANGE_PRESET_LABELS, CaseRangePreset } from '../../../../enums/caseRangePreset';
import { getTimeseriesKey, getTimeseriesName } from '../../../../lib/timeseriesProperties';
import type { AssetIdentifier, AssetInstanceDetails } from '../../../../types/asset';
import type { CalloutCaseDraft } from '../../../../types/calloutCaseDraft';
import type { NewAssetCase } from '../../../../types/case';
import type { CaseRangeShortcut } from '../../../../types/caseRangeShortcut';
import { useSaveAssetCase } from '../useSaveAssetCase';

const defaultDeps = { now: () => Date.now() };

export type UseCalloutCaseViewModelContextType = typeof defaultDeps;
export const UseCalloutCaseViewModelContext =
  createContext<UseCalloutCaseViewModelContextType>(defaultDeps);

const PRESETS = Object.values(CaseRangePreset);

export function useCalloutCaseViewModel(
  assetIdentifier: AssetIdentifier,
  series: readonly AssetInstanceDetails[],
) {
  const { now } = useContext(UseCalloutCaseViewModelContext);
  const saveCase = useSaveAssetCase(assetIdentifier);

  const seriesOptions = series.map((timeseries) => ({
    key: getTimeseriesKey(timeseries),
    name: getTimeseriesName(timeseries),
  }));

  function createDraft(): CalloutCaseDraft {
    const end = now();

    return {
      title: '',
      description: '',
      assignee: '',
      seriesKeys: seriesOptions.map(({ key }) => key),
      rangeStart: end - CASE_RANGE_DURATION_MS[CaseRangePreset.LAST_DAY],
      rangeEnd: end,
    };
  }

  function getShortcuts(): CaseRangeShortcut[] {
    const end = now();

    return PRESETS.map((preset) => ({
      id: preset,
      label: CASE_RANGE_PRESET_LABELS[preset],
      rangeStart: end - CASE_RANGE_DURATION_MS[preset],
      rangeEnd: end,
    }));
  }

  function hasValidRange(draft: CalloutCaseDraft): boolean {
    return draft.rangeEnd > draft.rangeStart;
  }

  function toNewCase(draft: CalloutCaseDraft): NewAssetCase {
    return {
      title: draft.title,
      description: draft.description,
      assignee: draft.assignee,
      timeseries: series
        .filter((timeseries) => draft.seriesKeys.includes(getTimeseriesKey(timeseries)))
        .map(({ space, externalId }) => ({ space, externalId })),
      rangeStart: draft.rangeStart,
      rangeEnd: draft.rangeEnd,
    };
  }

  function canSave(draft: CalloutCaseDraft): boolean {
    return saveCase.canSave(toNewCase(draft));
  }

  function save(draft: CalloutCaseDraft, onSaved: () => void): void {
    saveCase.save(toNewCase(draft), onSaved);
  }

  return {
    seriesOptions,
    hasSeries: seriesOptions.length > 0,
    createDraft,
    getShortcuts,
    hasValidRange,
    isSaving: saveCase.isSaving,
    hasSaveFailed: saveCase.hasSaveFailed,
    saveErrorReason: saveCase.saveErrorReason,
    canSave,
    save,
    discardSaveError: saveCase.discardSaveError,
  };
}

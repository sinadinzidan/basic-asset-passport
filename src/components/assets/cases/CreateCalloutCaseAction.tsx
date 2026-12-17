import { useState } from 'react';

import { CALLOUT_CASE_HINT, CASE_NO_NUMERIC_SERIES_MESSAGE } from '../../../constants/cases';
import { useCalloutCaseViewModel } from '../../../hooks/assets/cases/view-models/useCalloutCaseViewModel';
import type { AssetIdentifier, AssetInstanceDetails } from '../../../types/asset';
import type { CalloutCaseDraft } from '../../../types/calloutCaseDraft';
import type { CaseDraft } from '../../../types/caseDraft';
import type { CaseRange } from '../../../types/caseRange';

import { CaseFields } from './CaseFields';
import { CaseFormDialog } from './CaseFormDialog';
import { CaseRangePicker } from './CaseRangePicker';
import { CaseSeriesPicker } from './CaseSeriesPicker';

type CreateCalloutCaseActionProps = {
  assetIdentifier: AssetIdentifier;
  series: readonly AssetInstanceDetails[];
  className?: string;
};

export function CreateCalloutCaseAction({
  assetIdentifier,
  series,
  className,
}: CreateCalloutCaseActionProps) {
  const {
    seriesOptions,
    hasSeries,
    createDraft,
    getShortcuts,
    hasValidRange,
    isSaving,
    hasSaveFailed,
    saveErrorReason,
    canSave,
    save,
    discardSaveError,
  } = useCalloutCaseViewModel(assetIdentifier, series);

  const [draft, setDraft] = useState<CalloutCaseDraft | null>(null);

  function handleOpenChange(isNextOpen: boolean): void {
    setDraft(isNextOpen ? createDraft() : null);

    if (!isNextOpen) discardSaveError();
  }

  function handleSeriesChange(seriesKeys: string[]): void {
    setDraft((previous) => previous && { ...previous, seriesKeys });
  }

  function handleRangeChange(range: CaseRange): void {
    setDraft((previous) => previous && { ...previous, ...range });
  }

  function handleFieldsChange(fields: CaseDraft): void {
    setDraft((previous) => previous && { ...previous, ...fields });
  }

  function handleSubmit(): void {
    if (draft) save(draft, () => handleOpenChange(false));
  }

  return (
    <CaseFormDialog
      isOpen={draft !== null}
      onOpenChange={handleOpenChange}
      canOpen={hasSeries}
      disabledHint={CASE_NO_NUMERIC_SERIES_MESSAGE}
      isSaving={isSaving}
      canSubmit={draft !== null && canSave(draft)}
      hasSaveFailed={hasSaveFailed}
      saveErrorReason={saveErrorReason}
      onSubmit={handleSubmit}
      className={className}
    >
      {draft ? (
        <>
          <p className="text-sm">{CALLOUT_CASE_HINT}</p>
          <CaseSeriesPicker
            options={seriesOptions}
            selectedKeys={draft.seriesKeys}
            onChange={handleSeriesChange}
          />
          <CaseRangePicker
            value={draft}
            isValid={hasValidRange(draft)}
            shortcuts={getShortcuts()}
            onChange={handleRangeChange}
          />
          <CaseFields draft={draft} onChange={handleFieldsChange} />
        </>
      ) : null}
    </CaseFormDialog>
  );
}

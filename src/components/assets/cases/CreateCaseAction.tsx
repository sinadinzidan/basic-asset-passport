import type { ChartConfiguration } from '@flows/trend-chart';
import { useState } from 'react';

import { CASE_NO_SERIES_MESSAGE, CREATE_CASE_HINT } from '../../../constants/cases';
import { useCreateCaseViewModel } from '../../../hooks/assets/cases/view-models/useCreateCaseViewModel';
import type { AssetIdentifier, AssetInstanceDetails } from '../../../types/asset';
import type { CaseDraft } from '../../../types/caseDraft';
import { PropertyCell } from '../../general';

import { CaseFields } from './CaseFields';
import { CaseFormDialog } from './CaseFormDialog';
import { CaseSeriesNames } from './CaseSeriesNames';

const EMPTY_DRAFT: CaseDraft = { title: '', description: '', assignee: '' };

type CreateCaseActionProps = {
  assetIdentifier: AssetIdentifier;
  series: readonly AssetInstanceDetails[];
  configuration: ChartConfiguration;
  nowMs: number;
};

export function CreateCaseAction({
  assetIdentifier,
  series,
  configuration,
  nowMs,
}: CreateCaseActionProps) {
  const {
    series: shownSeries,
    hasSeries,
    rangeLabel,
    isSaving,
    hasSaveFailed,
    saveErrorReason,
    canSave,
    save,
    discardSaveError,
  } = useCreateCaseViewModel(assetIdentifier, series, configuration, nowMs);

  const [isOpen, setIsOpen] = useState(false);
  const [draft, setDraft] = useState<CaseDraft>(EMPTY_DRAFT);

  function handleOpenChange(isNextOpen: boolean): void {
    setIsOpen(isNextOpen);

    if (isNextOpen) return;

    setDraft(EMPTY_DRAFT);
    discardSaveError();
  }

  function handleSubmit(): void {
    save(draft, () => handleOpenChange(false));
  }

  return (
    <CaseFormDialog
      isOpen={isOpen}
      onOpenChange={handleOpenChange}
      canOpen={hasSeries}
      disabledHint={CASE_NO_SERIES_MESSAGE}
      isSaving={isSaving}
      canSubmit={canSave(draft)}
      hasSaveFailed={hasSaveFailed}
      saveErrorReason={saveErrorReason}
      onSubmit={handleSubmit}
      isCompact
    >
      <p className="text-sm">{CREATE_CASE_HINT}</p>
      <dl className="property-grid">
        <PropertyCell label="Time series" isFullWidth>
          <CaseSeriesNames series={shownSeries} />
        </PropertyCell>
        <PropertyCell label="Time range" isFullWidth>
          {rangeLabel}
        </PropertyCell>
      </dl>
      <CaseFields draft={draft} onChange={setDraft} />
    </CaseFormDialog>
  );
}

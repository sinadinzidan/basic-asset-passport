import type { ChartConfiguration } from '@flows/trend-chart';
import { IconClipboardPlus } from '@tabler/icons-react';
import { useState, type FormEvent } from 'react';

import {
  CASE_NO_SERIES_MESSAGE,
  CASE_SAVE_ERROR_TITLE,
  CREATE_CASE_DIALOG_TITLE,
  CREATE_CASE_HINT,
  CREATE_CASE_LABEL,
} from '../../../constants/cases';
import { AppAlertVariant } from '../../../enums/appAlertVariant';
import { useCreateCaseViewModel } from '../../../hooks/assets/cases/view-models/useCreateCaseViewModel';
import type { AssetIdentifier, AssetInstanceDetails } from '../../../types/asset';
import type { CaseDraft } from '../../../types/caseDraft';
import { AppAlert, GeneralButton, GeneralDialog } from '../../general';

import { CaseFields } from './CaseFields';

const CREATE_CASE_FORM_ID = 'create-case-form';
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
    seriesNames,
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

  function handleCreateClick(): void {
    handleOpenChange(true);
  }

  function handleCancelClick(): void {
    handleOpenChange(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    save(draft, () => handleOpenChange(false));
  }

  return (
    <>
      <GeneralButton
        type="button"
        size="sm"
        variant="outline"
        className="h-8"
        disabled={!hasSeries}
        title={hasSeries ? undefined : CASE_NO_SERIES_MESSAGE}
        onClick={handleCreateClick}
      >
        <IconClipboardPlus aria-hidden className="size-4" />
        {CREATE_CASE_LABEL}
      </GeneralButton>
      <GeneralDialog
        isOpen={isOpen}
        onOpenChange={handleOpenChange}
        title={CREATE_CASE_DIALOG_TITLE}
        footer={
          <>
            <GeneralButton disabled={isSaving} onClick={handleCancelClick} variant="outline">
              Cancel
            </GeneralButton>
            <GeneralButton disabled={!canSave(draft)} form={CREATE_CASE_FORM_ID} type="submit">
              {isSaving ? 'Saving...' : CREATE_CASE_LABEL}
            </GeneralButton>
          </>
        }
      >
        <form className="flex flex-col gap-4" id={CREATE_CASE_FORM_ID} onSubmit={handleSubmit}>
          <p className="text-sm">{CREATE_CASE_HINT}</p>
          <dl className="property-grid">
            <div className="property-cell col-span-full">
              <dt className="property-label">Time series</dt>
              <dd className="mt-1 text-sm font-medium text-base-foreground">
                <ul className="flex flex-wrap gap-x-4 gap-y-1">
                  {seriesNames.map((name, index) => (
                    <li key={`${name}-${index}`}>{name}</li>
                  ))}
                </ul>
              </dd>
            </div>
            <div className="property-cell col-span-full">
              <dt className="property-label">Time range</dt>
              <dd className="mt-1 text-sm font-medium text-base-foreground">{rangeLabel}</dd>
            </div>
          </dl>
          <CaseFields draft={draft} onChange={setDraft} />
          {hasSaveFailed ? (
            <AppAlert variant={AppAlertVariant.ERROR} title={CASE_SAVE_ERROR_TITLE}>
              {saveErrorReason}
            </AppAlert>
          ) : null}
        </form>
      </GeneralDialog>
    </>
  );
}

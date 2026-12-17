import { IconClipboardPlus } from '@tabler/icons-react';
import { useState, type FormEvent } from 'react';

import {
  CALLOUT_CASE_HINT,
  CASE_NO_NUMERIC_SERIES_MESSAGE,
  CASE_SAVE_ERROR_TITLE,
  CREATE_CASE_DIALOG_TITLE,
  CREATE_CASE_LABEL,
} from '../../../constants/cases';
import { AppAlertVariant } from '../../../enums/appAlertVariant';
import { useCalloutCaseViewModel } from '../../../hooks/assets/cases/view-models/useCalloutCaseViewModel';
import type { AssetIdentifier, AssetInstanceDetails } from '../../../types/asset';
import type { CalloutCaseDraft } from '../../../types/calloutCaseDraft';
import type { CaseDraft } from '../../../types/caseDraft';
import { AppAlert, GeneralButton, GeneralDialog } from '../../general';

import { CaseFields } from './CaseFields';
import { CaseRangePicker } from './CaseRangePicker';
import { CaseSeriesPicker } from './CaseSeriesPicker';

const CALLOUT_CASE_FORM_ID = 'callout-case-form';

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

  function handleCreateClick(): void {
    handleOpenChange(true);
  }

  function handleCancelClick(): void {
    handleOpenChange(false);
  }

  function handleSeriesChange(seriesKeys: string[]): void {
    setDraft((previous) => previous && { ...previous, seriesKeys });
  }

  function handleRangeChange(range: Pick<CalloutCaseDraft, 'rangeStart' | 'rangeEnd'>): void {
    setDraft((previous) => previous && { ...previous, ...range });
  }

  function handleFieldsChange(fields: CaseDraft): void {
    setDraft((previous) => previous && { ...previous, ...fields });
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    if (draft) save(draft, () => handleOpenChange(false));
  }

  return (
    <>
      <GeneralButton
        type="button"
        variant="outline"
        disabled={!hasSeries}
        title={hasSeries ? undefined : CASE_NO_NUMERIC_SERIES_MESSAGE}
        onClick={handleCreateClick}
        className={className}
      >
        <IconClipboardPlus aria-hidden className="size-4" />
        {CREATE_CASE_LABEL}
      </GeneralButton>
      <GeneralDialog
        isOpen={draft !== null}
        onOpenChange={handleOpenChange}
        title={CREATE_CASE_DIALOG_TITLE}
        footer={
          <>
            <GeneralButton disabled={isSaving} onClick={handleCancelClick} variant="outline">
              Cancel
            </GeneralButton>
            <GeneralButton
              disabled={draft === null || !canSave(draft)}
              form={CALLOUT_CASE_FORM_ID}
              type="submit"
            >
              {isSaving ? 'Saving...' : CREATE_CASE_LABEL}
            </GeneralButton>
          </>
        }
      >
        {draft ? (
          <form className="flex flex-col gap-4" id={CALLOUT_CASE_FORM_ID} onSubmit={handleSubmit}>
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
            {hasSaveFailed ? (
              <AppAlert variant={AppAlertVariant.ERROR} title={CASE_SAVE_ERROR_TITLE}>
                {saveErrorReason}
              </AppAlert>
            ) : null}
          </form>
        ) : null}
      </GeneralDialog>
    </>
  );
}

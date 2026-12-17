import { IconClipboardPlus } from '@tabler/icons-react';
import { useId, type FormEvent, type ReactNode } from 'react';

import {
  CASE_SAVE_ERROR_TITLE,
  CASE_SAVING_LABEL,
  CREATE_CASE_DIALOG_TITLE,
  CREATE_CASE_LABEL,
} from '../../../constants/cases';
import { AppAlertVariant } from '../../../enums/appAlertVariant';
import { ActionHint, AppAlert, GeneralButton, GeneralDialog } from '../../general';

type CaseFormDialogProps = {
  isOpen: boolean;
  onOpenChange: (isOpen: boolean) => void;
  canOpen: boolean;
  disabledHint: string;
  isSaving: boolean;
  canSubmit: boolean;
  hasSaveFailed: boolean;
  saveErrorReason: string | null;
  onSubmit: () => void;
  isCompact?: boolean;
  className?: string;
  children: ReactNode;
};

export function CaseFormDialog({
  isOpen,
  onOpenChange,
  canOpen,
  disabledHint,
  isSaving,
  canSubmit,
  hasSaveFailed,
  saveErrorReason,
  onSubmit,
  isCompact = false,
  className,
  children,
}: CaseFormDialogProps) {
  const formId = useId();

  function handleOpenClick(): void {
    onOpenChange(true);
  }

  function handleCancelClick(): void {
    onOpenChange(false);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();
    onSubmit();
  }

  return (
    <>
      <ActionHint hint={canOpen ? undefined : disabledHint} className={className}>
        {(hintId) => (
          <GeneralButton
            type="button"
            size={isCompact ? 'sm' : undefined}
            variant="outline"
            disabled={!canOpen}
            aria-describedby={hintId}
            onClick={handleOpenClick}
            className="w-full"
          >
            <IconClipboardPlus aria-hidden className="size-4" />
            {CREATE_CASE_LABEL}
          </GeneralButton>
        )}
      </ActionHint>
      <GeneralDialog
        isOpen={isOpen}
        onOpenChange={onOpenChange}
        title={CREATE_CASE_DIALOG_TITLE}
        footer={
          <>
            <GeneralButton disabled={isSaving} onClick={handleCancelClick} variant="outline">
              Cancel
            </GeneralButton>
            <GeneralButton disabled={!canSubmit} form={formId} type="submit">
              {isSaving ? CASE_SAVING_LABEL : CREATE_CASE_LABEL}
            </GeneralButton>
          </>
        }
      >
        <form className="flex flex-col gap-4" id={formId} onSubmit={handleSubmit}>
          {children}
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

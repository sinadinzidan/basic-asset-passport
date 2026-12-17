import { Input } from '@cognite/aura/components/input';
import { Label } from '@cognite/aura/components/label';
import { Textarea } from '@cognite/aura/components/textarea';
import { useId, type ChangeEvent } from 'react';

import {
  CASE_ASSIGNEE_MAX_LENGTH,
  CASE_ASSIGNEE_PLACEHOLDER,
  CASE_DESCRIPTION_MAX_LENGTH,
  CASE_DESCRIPTION_PLACEHOLDER,
  CASE_TITLE_MAX_LENGTH,
  CASE_TITLE_PLACEHOLDER,
} from '../../../constants/cases';
import type { CaseDraft } from '../../../types/caseDraft';

type CaseFieldsProps = {
  draft: CaseDraft;
  onChange: (draft: CaseDraft) => void;
};

export function CaseFields({ draft, onChange }: CaseFieldsProps) {
  const fieldId = useId();

  const titleId = `${fieldId}-title`;
  const assigneeId = `${fieldId}-assignee`;
  const descriptionId = `${fieldId}-description`;

  function handleTitleChange(event: ChangeEvent<HTMLInputElement>): void {
    onChange({ ...draft, title: event.target.value });
  }

  function handleAssigneeChange(event: ChangeEvent<HTMLInputElement>): void {
    onChange({ ...draft, assignee: event.target.value });
  }

  function handleDescriptionChange(event: ChangeEvent<HTMLTextAreaElement>): void {
    onChange({ ...draft, description: event.target.value });
  }

  return (
    <>
      <div className="flex flex-col gap-2">
        <Label htmlFor={titleId} required>
          Title
        </Label>
        <div className="hud-field-box">
          <Input
            className="hud-field-box__control"
            id={titleId}
            maxLength={CASE_TITLE_MAX_LENGTH}
            onChange={handleTitleChange}
            placeholder={CASE_TITLE_PLACEHOLDER}
            value={draft.title}
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={assigneeId} required>
          Assign to
        </Label>
        <div className="hud-field-box">
          <Input
            className="hud-field-box__control"
            id={assigneeId}
            maxLength={CASE_ASSIGNEE_MAX_LENGTH}
            onChange={handleAssigneeChange}
            placeholder={CASE_ASSIGNEE_PLACEHOLDER}
            value={draft.assignee}
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor={descriptionId}>Description</Label>
        <div className="hud-field-box">
          <Textarea
            className="hud-field-box__control"
            id={descriptionId}
            maxLength={CASE_DESCRIPTION_MAX_LENGTH}
            onChange={handleDescriptionChange}
            placeholder={CASE_DESCRIPTION_PLACEHOLDER}
            rows={4}
            value={draft.description}
          />
        </div>
      </div>
    </>
  );
}

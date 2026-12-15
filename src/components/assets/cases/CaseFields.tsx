import { Input } from '@cognite/aura/components/input';
import { Label } from '@cognite/aura/components/label';
import { Textarea } from '@cognite/aura/components/textarea';
import type { ChangeEvent } from 'react';

import {
  CASE_ASSIGNEE_MAX_LENGTH,
  CASE_DESCRIPTION_MAX_LENGTH,
  CASE_TITLE_MAX_LENGTH,
} from '../../../constants/cases';
import type { CaseDraft } from '../../../types/caseDraft';

type CaseFieldsProps = {
  draft: CaseDraft;
  onChange: (draft: CaseDraft) => void;
};

export function CaseFields({ draft, onChange }: CaseFieldsProps) {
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
        <Label htmlFor="case-title" required>
          Title
        </Label>
        <div className="hud-field-box">
          <Input
            className="hud-field-box__control"
            id="case-title"
            maxLength={CASE_TITLE_MAX_LENGTH}
            onChange={handleTitleChange}
            placeholder="Say what needs looking into"
            value={draft.title}
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="case-assignee" required>
          Assign to
        </Label>
        <div className="hud-field-box">
          <Input
            className="hud-field-box__control"
            id="case-assignee"
            maxLength={CASE_ASSIGNEE_MAX_LENGTH}
            onChange={handleAssigneeChange}
            placeholder="Name of the person who takes the case"
            value={draft.assignee}
          />
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <Label htmlFor="case-description">Description</Label>
        <div className="hud-field-box">
          <Textarea
            className="hud-field-box__control"
            id="case-description"
            maxLength={CASE_DESCRIPTION_MAX_LENGTH}
            onChange={handleDescriptionChange}
            placeholder="Describe what you see in the chart"
            rows={4}
            value={draft.description}
          />
        </div>
      </div>
    </>
  );
}

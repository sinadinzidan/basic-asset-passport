import { Label } from '@cognite/aura/components/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@cognite/aura/components/select';
import { useId } from 'react';

import { CASE_SERIES_LABEL, CASE_SERIES_PLACEHOLDER } from '../../../constants/cases';
import type { CaseSeries } from '../../../types/caseSeries';

type CaseSeriesPickerProps = {
  options: readonly CaseSeries[];
  selectedKeys: readonly string[];
  onChange: (selectedKeys: string[]) => void;
};

export function CaseSeriesPicker({ options, selectedKeys, onChange }: CaseSeriesPickerProps) {
  const triggerId = useId();

  function handleValueChange(next: string[]): void {
    onChange(options.map((option) => option.key).filter((key) => next.includes(key)));
  }

  function describeSelection(selected: unknown): string {
    const names = options
      .filter((option) => Array.isArray(selected) && selected.includes(option.key))
      .map((option) => option.name);

    return names.length > 0 ? names.join(', ') : CASE_SERIES_PLACEHOLDER;
  }

  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={triggerId} required>
        {CASE_SERIES_LABEL}
      </Label>
      <div className="hud-field-box">
        <Select multiple value={[...selectedKeys]} onValueChange={handleValueChange}>
          <SelectTrigger id={triggerId}>
            <SelectValue placeholder={CASE_SERIES_PLACEHOLDER}>{describeSelection}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {options.map((option) => (
              <SelectItem key={option.key} value={option.key}>
                {option.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
    </div>
  );
}

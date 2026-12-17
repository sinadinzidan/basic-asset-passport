import { DateTimeRangePicker } from '@cognite/aura/components/date-time-pickers';
import { Label } from '@cognite/aura/components/label';
import type { Dayjs } from 'dayjs';
import { useId } from 'react';

import {
  CASE_PICKER_FORMAT,
  CASE_RANGE_INVALID_MESSAGE,
  CASE_RANGE_PICKER_LABEL,
} from '../../../constants/cases';
import { fromPickerDate, toPickerDate, toPickerShortcuts } from '../../../lib/caseRangeInput';
import type { CaseRange } from '../../../types/caseRange';
import type { CaseRangeShortcut } from '../../../types/caseRangeShortcut';

type CaseRangePickerProps = {
  value: CaseRange;
  isValid: boolean;
  shortcuts: readonly CaseRangeShortcut[];
  onChange: (range: CaseRange) => void;
};

export function CaseRangePicker({ value, isValid, shortcuts, onChange }: CaseRangePickerProps) {
  const labelId = useId();

  function handleChange([start, end]: [Dayjs | null, Dayjs | null]): void {
    const rangeStart = fromPickerDate(start);
    const rangeEnd = fromPickerDate(end);

    if (rangeStart !== null && rangeEnd !== null) onChange({ rangeStart, rangeEnd });
  }

  return (
    <div className="flex flex-col gap-2">
      <Label id={labelId} required>
        {CASE_RANGE_PICKER_LABEL}
      </Label>
      <div className="hud-field-box">
        <div role="group" aria-labelledby={labelId} className="case-range-picker">
          <DateTimeRangePicker
            value={[toPickerDate(value.rangeStart), toPickerDate(value.rangeEnd)]}
            onChange={handleChange}
            format={CASE_PICKER_FORMAT}
            timeFormat="24h"
            shortcuts={toPickerShortcuts(shortcuts)}
            defaultDate={toPickerDate(value.rangeEnd)}
          />
        </div>
      </div>
      {isValid ? null : (
        <p className="text-sm text-critical-foreground-strong" role="alert">
          {CASE_RANGE_INVALID_MESSAGE}
        </p>
      )}
    </div>
  );
}

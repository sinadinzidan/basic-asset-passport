import { DateTimeRangePicker, type ShortcutItem } from '@cognite/aura/components/date-time-pickers';
import { Label } from '@cognite/aura/components/label';
import dayjs, { type Dayjs } from 'dayjs';
import { useId } from 'react';

import {
  CASE_PICKER_FORMAT,
  CASE_RANGE_INVALID_MESSAGE,
  CASE_RANGE_PICKER_LABEL,
} from '../../../constants/cases';
import { parseUtcInputValue, toUtcInputValue } from '../../../lib/caseRangeInput';
import type { CaseRangeShortcut } from '../../../types/caseRangeShortcut';

const UTC_INPUT_FORMAT = 'YYYY-MM-DDTHH:mm';

type CaseRange = { rangeStart: number; rangeEnd: number };
type PickerRange = [Dayjs | null, Dayjs | null];

type CaseRangePickerProps = {
  value: CaseRange;
  isValid: boolean;
  shortcuts: readonly CaseRangeShortcut[];
  onChange: (range: CaseRange) => void;
};

export function CaseRangePicker({ value, isValid, shortcuts, onChange }: CaseRangePickerProps) {
  const labelId = useId();

  const pickerShortcuts: ShortcutItem[] = shortcuts.map((shortcut) => ({
    id: shortcut.id,
    label: shortcut.label,
    getValue: (): PickerRange => [
      toPickerDate(shortcut.rangeStart),
      toPickerDate(shortcut.rangeEnd),
    ],
  }));

  function handleChange(next: PickerRange): void {
    const rangeStart = fromPickerDate(next[0]);
    const rangeEnd = fromPickerDate(next[1]);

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
            shortcuts={pickerShortcuts}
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

function toPickerDate(timestampMs: number): Dayjs {
  return dayjs(toUtcInputValue(timestampMs));
}

function fromPickerDate(date: Dayjs | null): number | null {
  return date ? parseUtcInputValue(date.format(UTC_INPUT_FORMAT)) : null;
}

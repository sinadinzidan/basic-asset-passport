import type { ShortcutItem } from '@cognite/aura/components/date-time-pickers';
import dayjs, { type Dayjs } from 'dayjs';

import { CASE_UTC_INPUT_FORMAT } from '../constants/cases';
import type { CaseRangeShortcut } from '../types/caseRangeShortcut';

const INPUT_MINUTE_LENGTH = 16;

type PickerRange = [Dayjs | null, Dayjs | null];

export function toUtcInputValue(timestampMs: number): string {
  return new Date(timestampMs).toISOString().slice(0, INPUT_MINUTE_LENGTH);
}

export function parseUtcInputValue(value: string): number | null {
  if (value.length !== INPUT_MINUTE_LENGTH) return null;

  const timestampMs = Date.parse(`${value}:00.000Z`);

  return Number.isNaN(timestampMs) ? null : timestampMs;
}

export function toPickerDate(timestampMs: number): Dayjs {
  return dayjs(toUtcInputValue(timestampMs));
}

export function fromPickerDate(date: Dayjs | null): number | null {
  return date ? parseUtcInputValue(date.format(CASE_UTC_INPUT_FORMAT)) : null;
}

export function toPickerShortcuts(shortcuts: readonly CaseRangeShortcut[]): ShortcutItem[] {
  return shortcuts.map((shortcut) => ({
    id: shortcut.id,
    label: shortcut.label,
    getValue: (): PickerRange => [
      toPickerDate(shortcut.rangeStart),
      toPickerDate(shortcut.rangeEnd),
    ],
  }));
}

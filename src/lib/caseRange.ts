import { CASE_TIME_LOCALE, CASE_TIME_ZONE, CASE_TIME_ZONE_SUFFIX } from '../constants/cases';

const CASE_TIME_FORMAT = new Intl.DateTimeFormat(CASE_TIME_LOCALE, {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: CASE_TIME_ZONE,
});

export function formatCaseRange(startMs: number, endMs: number): string {
  return `${formatCaseTime(startMs)} – ${formatCaseTime(endMs)}`;
}

function formatCaseTime(timestampMs: number): string {
  return `${CASE_TIME_FORMAT.format(new Date(timestampMs))}${CASE_TIME_ZONE_SUFFIX}`;
}

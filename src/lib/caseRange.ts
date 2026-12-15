const CASE_TIME_FORMAT = new Intl.DateTimeFormat('en-GB', {
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
  timeZone: 'UTC',
});

export function formatCaseTime(timestampMs: number): string {
  return `${CASE_TIME_FORMAT.format(new Date(timestampMs))} UTC`;
}

export function formatCaseRange(startMs: number, endMs: number): string {
  return `${formatCaseTime(startMs)} – ${formatCaseTime(endMs)}`;
}

const INPUT_MINUTE_LENGTH = 16;

export function toUtcInputValue(timestampMs: number): string {
  return new Date(timestampMs).toISOString().slice(0, INPUT_MINUTE_LENGTH);
}

export function parseUtcInputValue(value: string): number | null {
  if (value.length !== INPUT_MINUTE_LENGTH) return null;

  const timestampMs = Date.parse(`${value}:00.000Z`);

  return Number.isNaN(timestampMs) ? null : timestampMs;
}

export function readTimeMs(timestamp: string | null): number | null {
  const timeMs = timestamp === null ? Number.NaN : Date.parse(timestamp);

  return Number.isNaN(timeMs) ? null : timeMs;
}

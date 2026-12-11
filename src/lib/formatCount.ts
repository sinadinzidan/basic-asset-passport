const LOCALE = 'en-GB';

export function formatCount(count: number): string {
  return count.toLocaleString(LOCALE);
}

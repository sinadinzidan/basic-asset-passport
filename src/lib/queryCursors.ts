export function nextPageCursor(
  items: readonly unknown[] | undefined,
  cursor: string | undefined,
  pageLimit: number,
): string | undefined {
  return (items?.length ?? 0) < pageLimit ? undefined : cursor;
}

export function toCursors(
  cursors: Partial<Record<string, string>>,
): Record<string, string> | undefined {
  const entries = Object.entries(cursors).filter(
    (entry): entry is [string, string] => entry[1] !== undefined,
  );

  return entries.length > 0 ? Object.fromEntries(entries) : undefined;
}

const NAME_COLLATOR_OPTIONS: Intl.CollatorOptions = { sensitivity: 'base' };

export function compareNames(first: string, second: string): number {
  return first.localeCompare(second, undefined, NAME_COLLATOR_OPTIONS);
}

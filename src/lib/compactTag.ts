const NON_ALPHANUMERIC = /[^\dA-Z]/g;

export function compactTag(text: string): string {
  return text.toUpperCase().replace(NON_ALPHANUMERIC, '');
}

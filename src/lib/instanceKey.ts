const INSTANCE_KEY_SEPARATOR = ':';

type InstanceReference = { space: string; externalId: string };

export function getInstanceKey({ space, externalId }: InstanceReference): string {
  return `${space}${INSTANCE_KEY_SEPARATOR}${externalId}`;
}

export function isSameInstance(
  instance: InstanceReference,
  other: Partial<InstanceReference> | undefined,
): boolean {
  return other?.space === instance.space && other.externalId === instance.externalId;
}

export function parseInstanceKey(key: string): InstanceReference | undefined {
  const separator = key.indexOf(INSTANCE_KEY_SEPARATOR);
  const space = key.slice(0, Math.max(separator, 0));
  const externalId = key.slice(separator + INSTANCE_KEY_SEPARATOR.length);

  return separator > 0 && externalId !== '' ? { space, externalId } : undefined;
}

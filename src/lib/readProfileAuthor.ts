import type { AssetContextType } from '../types/assetContext';
import type { ProfileAuthor } from '../types/profileAuthor';

export async function readProfileAuthor(
  client: Pick<AssetContextType, 'profiles'>,
): Promise<ProfileAuthor | null> {
  try {
    const profile = await client.profiles.me();
    const name = profile.displayName?.trim() || profile.email?.trim();

    return name ? { name, userIdentifier: profile.userIdentifier } : null;
  } catch {
    return null;
  }
}

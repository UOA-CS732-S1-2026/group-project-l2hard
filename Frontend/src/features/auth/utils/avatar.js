/**
 * File responsibility: Build one stable user avatar URL for every UI surface.
 */
const DEFAULT_AVATAR_SEED = 'ForkcastUser';

const buildDicebearAvatar = (seed) =>
  `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(seed || DEFAULT_AVATAR_SEED)}`;

export const getUserAvatarUrl = (user = null) => {
  const storedAvatar = String(user?.avatar || '').trim();
  if (storedAvatar) return storedAvatar;

  return buildDicebearAvatar(
    user?.username || user?.name || user?.email || DEFAULT_AVATAR_SEED
  );
};

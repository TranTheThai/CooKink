type ProfilePathSource =
  | {
      username?: unknown;
      _id?: unknown;
      id?: unknown;
      uid?: unknown;
    }
  | null
  | undefined;

const toNonEmptyString = (value: unknown) =>
  typeof value === 'string' && value.trim().length > 0 ? value.trim() : '';

export const normalizeProfileUsername = (value: unknown) =>
  toNonEmptyString(value)
    .replace(/^@+/, '')
    .toLowerCase();

export const getProfileIdentifier = (source: ProfilePathSource) => {
  if (!source) return '';
  const fallbackId =
    toNonEmptyString(source._id) || toNonEmptyString(source.id) || toNonEmptyString(source.uid);
  const username = normalizeProfileUsername(source.username);
  const generatedDisplayUsername = fallbackId
    ? `user_${fallbackId.slice(0, 6).toLowerCase()}`
    : '';

  return (
    (username && username !== generatedDisplayUsername ? username : '') ||
    fallbackId ||
    username
  );
};

export const getProfilePath = (source: ProfilePathSource, fallback = '') => {
  const identifier = getProfileIdentifier(source);
  return identifier ? `/profile/${encodeURIComponent(identifier)}` : fallback;
};

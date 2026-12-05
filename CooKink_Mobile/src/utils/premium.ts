import { AuthUser } from '../types/auth';

/**
 * Checks if the user is a Premium subscriber.
 * @param user The authenticated user object
 * @returns boolean indicating if the user has an active Premium plan
 */
export const getIsPremiumUser = (user?: AuthUser | null): boolean => {
  if (!user) return false;
  
  // Return true if premium isActive is explicitly true
  if (user.premium && typeof user.premium.isActive === 'boolean') {
    return user.premium.isActive;
  }

  return false;
};

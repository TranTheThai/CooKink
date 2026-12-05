export const ADMIN_GATE_SESSION_KEY = 'cookink-admin-login-gate';
export const ADMIN_AUTH_SESSION_KEY = 'cookink-admin-auth-session';

export const hasAdminGateSession = () =>
  typeof window !== 'undefined' && sessionStorage.getItem(ADMIN_GATE_SESSION_KEY) === '1';

export const setAdminGateSession = () => {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(ADMIN_GATE_SESSION_KEY, '1');
};

export const clearAdminGateSession = () => {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(ADMIN_GATE_SESSION_KEY);
};

export const hasAdminAuthSession = () =>
  typeof window !== 'undefined' && sessionStorage.getItem(ADMIN_AUTH_SESSION_KEY) === '1';

export const setAdminAuthSession = () => {
  if (typeof window === 'undefined') return;
  sessionStorage.setItem(ADMIN_AUTH_SESSION_KEY, '1');
};

export const clearAdminAuthSession = () => {
  if (typeof window === 'undefined') return;
  sessionStorage.removeItem(ADMIN_AUTH_SESSION_KEY);
};

export const clearAdminSessions = () => {
  clearAdminGateSession();
  clearAdminAuthSession();
};

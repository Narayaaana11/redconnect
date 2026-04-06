export const AUTH_TOKEN_KEY = 'redconnect_token';
export const AUTH_USER_KEY = 'redconnect_user';

export type UserRole =
  | 'donor'
  | 'receiver'
  | 'hospital'
  | 'admin'
  | 'patient'
  | 'camp_admin'
  | 'super_admin';

export interface AuthUser {
  _id?: string;
  id?: string;
  name?: string;
  fullName?: string;
  email?: string;
  role?: UserRole | string;
  [key: string]: unknown;
}

export const normalizeUserRole = (role: string | null | undefined): UserRole | null => {
  if (!role) return null;

  const normalized = role.toLowerCase().trim();
  if (normalized === 'patient') return 'receiver';
  if (normalized === 'camp_admin' || normalized === 'super_admin') return 'admin';
  if (normalized === 'donor' || normalized === 'receiver' || normalized === 'hospital' || normalized === 'admin') {
    return normalized;
  }

  return null;
};

export const setAuth = (token: string, user: AuthUser) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(AUTH_TOKEN_KEY, token);
  window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
};

export const setAuthUser = (user: AuthUser) => {
  if (typeof window === 'undefined') return;
  window.localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
};

export const clearAuth = () => {
  if (typeof window === 'undefined') return;
  window.localStorage.removeItem(AUTH_TOKEN_KEY);
  window.localStorage.removeItem(AUTH_USER_KEY);
};

export const getAuthToken = () => {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem(AUTH_TOKEN_KEY);
};

export const getAuthUser = () => {
  if (typeof window === 'undefined') return null;
  const raw = window.localStorage.getItem(AUTH_USER_KEY);
  if (!raw) return null;

  try {
    return JSON.parse(raw) as AuthUser;
  } catch {
    return null;
  }
};

export const getAuthUserRole = () => {
  const user = getAuthUser();
  return normalizeUserRole(typeof user?.role === 'string' ? user.role : null);
};

export const authHeaders = () => {
  const token = getAuthToken();
  return token ? { Authorization: `Bearer ${token}` } : {};
};

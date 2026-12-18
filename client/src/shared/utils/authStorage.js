/**
 * Keeps the login session in localStorage so it survives a page reload.
 *
 * Trade-off: localStorage is readable by any script on the page, so an XSS bug
 * could steal the token. An httpOnly cookie avoids that but needs extra
 * CSRF/logout handling. For a 2-user app that renders no user-generated HTML,
 * a Bearer token in localStorage is a reasonable, simpler choice.
 */
const TOKEN_KEY = 'rm.token';
const USER_KEY = 'rm.user';
// Kept after logout on purpose: the login form pre-fills the last name used on
// this device, so on his phone only the password has to be typed.
const LAST_NAME_KEY = 'rm.lastName';

export const authStorage = {
  load() {
    const token = localStorage.getItem(TOKEN_KEY);
    const rawUser = localStorage.getItem(USER_KEY);
    if (!token || !rawUser) return null;
    try {
      return { token, user: JSON.parse(rawUser) };
    } catch {
      return null;
    }
  },

  getToken() {
    return localStorage.getItem(TOKEN_KEY);
  },

  save({ token, user }) {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
    localStorage.setItem(LAST_NAME_KEY, user.name);
  },

  getLastName() {
    return localStorage.getItem(LAST_NAME_KEY) ?? '';
  },

  clear() {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
  },
};

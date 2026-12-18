import axios from 'axios';
import { authStorage } from '../utils/authStorage';

/**
 * One shared axios instance for the whole app.
 *  - adds the JWT to every request
 *  - unwraps { success, data } so callers get `data` directly
 *  - turns every failure into an Error whose message can be shown to the user
 */
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:5000/api',
  timeout: 20000,
});

// AuthProvider registers a function here, so the API layer can log the user
// out on an expired token without importing React code.
let onUnauthorized = () => {};
export function setUnauthorizedHandler(handler) {
  onUnauthorized = handler;
}

api.interceptors.request.use((config) => {
  const token = authStorage.getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

api.interceptors.response.use(
  // A file download (responseType: 'blob') is the file itself, not { success, data }.
  (response) => (response.config.responseType === 'blob' ? response.data : response.data.data),
  (error) => {
    const status = error.response?.status;
    const fallback =
      error.config?.responseType === 'blob'
        ? 'Could not load the file. Please try again.'
        : 'Something went wrong. Please try again.';
    const message = error.response
      ? (error.response.data?.message ?? fallback)
      : 'Cannot reach the server. Check your internet connection.';

    // A 401 on a request that carried a token means the session ended.
    // (A 401 from the login form itself just means a wrong password.)
    if (status === 401 && error.config?.headers?.Authorization) {
      onUnauthorized();
    }

    const appError = new Error(message);
    appError.status = status;
    return Promise.reject(appError);
  },
);

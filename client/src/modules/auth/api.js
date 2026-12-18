import { api } from '../../shared/api/client';

/** @returns {Promise<{ token: string, user: { _id: string, name: string } }>} */
export function login({ name, password }) {
  return api.post('/auth/login', { name, password });
}

/** @returns {Promise<{ user: { id: string, name: string } }>} */
export function getMe() {
  return api.get('/auth/me');
}

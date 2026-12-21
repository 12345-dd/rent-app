import { useQuery } from '@tanstack/react-query';
import { getMe, getPeople } from './api';

export const peopleKey = ['people'];

/**
 * The logged-in person as the server sees them now (name + role). The role
 * comes from APP_ADMINS, so asking again picks up a change without logging in.
 */
export function useMe(enabled) {
  return useQuery({ queryKey: ['auth', 'me'], queryFn: getMe, enabled, staleTime: 5 * 60 * 1000 });
}

/** "Admin" or "Family member", shown under the name. */
export function roleLabel(user) {
  return user?.role === 'admin' ? 'Admin' : 'Family member';
}

/** Names to pick from for "received by" (a new name typed there is added by the server). */
export function usePeople() {
  return useQuery({ queryKey: peopleKey, queryFn: getPeople, staleTime: 5 * 60 * 1000 });
}

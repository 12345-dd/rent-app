import { useQuery } from '@tanstack/react-query';
import { getPeople } from './api';

export const peopleKey = ['people'];

/** Names to pick from for "received by" (a new name typed there is added by the server). */
export function usePeople() {
  return useQuery({ queryKey: peopleKey, queryFn: getPeople, staleTime: 5 * 60 * 1000 });
}

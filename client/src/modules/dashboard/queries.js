import { useQuery } from '@tanstack/react-query';
import { getDashboard } from './api';

/** The home screen's figures. Refetched each time the dashboard opens (TanStack's default). */
export function useDashboard() {
  return useQuery({ queryKey: ['dashboard'], queryFn: getDashboard });
}

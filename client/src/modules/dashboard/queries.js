import { useQuery } from '@tanstack/react-query';
import { getDashboard, getMonthlyReport } from './api';

/** The home screen's figures. Refetched each time the dashboard opens (TanStack's default). */
export function useDashboard() {
  return useQuery({ queryKey: ['dashboard'], queryFn: getDashboard });
}

/** The month-end report: refetched each time the report page opens, like the dashboard. */
export function useMonthlyReport(month) {
  return useQuery({ queryKey: ['dashboard', 'report', month], queryFn: () => getMonthlyReport(month) });
}

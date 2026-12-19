import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { peopleKey } from '../auth';
import * as paymentsApi from './api';

export const paymentKeys = {
  all: ['payments'],
  month: (month) => ['payments', 'month', month],
  ledger: (tenancyId) => ['payments', 'ledger', tenancyId],
  status: ['payments', 'status'],
};

/** One family's rent account: balance, unpaid bills, next bill, statement. */
export function useLedger(tenancyId, options = {}) {
  return useQuery({ queryKey: paymentKeys.ledger(tenancyId), queryFn: () => paymentsApi.getLedger(tenancyId), ...options });
}

/** Every family living here now, with what they owe. Most overdue first. */
export function useRentStatus() {
  return useQuery({ queryKey: paymentKeys.status, queryFn: paymentsApi.getRentStatus });
}

/** Payments received in a month, with totals. */
export function usePayments(month) {
  return useQuery({ queryKey: paymentKeys.month(month), queryFn: () => paymentsApi.getPayments(month) });
}

// A payment changes balances everywhere (ledger, status list, month list).
function useRefreshPayments() {
  const queryClient = useQueryClient();
  return () => {
    queryClient.invalidateQueries({ queryKey: paymentKeys.all });
    queryClient.invalidateQueries({ queryKey: peopleKey }); // a new "received by" name may have been added
  };
}

export function useRecordPayment() {
  const refresh = useRefreshPayments();
  return useMutation({ mutationFn: paymentsApi.recordPayment, onSuccess: refresh });
}

export function useDeletePayment() {
  const refresh = useRefreshPayments();
  return useMutation({ mutationFn: paymentsApi.deletePayment, onSuccess: refresh });
}

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as billingApi from './api';

export const billingKeys = {
  all: ['billing'],
  sheet: (house, month) => ['billing', 'sheet', house, month],
};

/** Who can be billed in a house for a month, and the bills already made. */
export function useBillingSheet(house, month) {
  return useQuery({
    queryKey: billingKeys.sheet(house, month),
    queryFn: () => billingApi.getSheet(house, month),
    enabled: Boolean(house && month),
  });
}

/** Works out the bills without saving them. */
export function usePreviewBills() {
  return useMutation({ mutationFn: billingApi.previewBills });
}

export function useGenerateBills() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: billingApi.generateBills,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: billingKeys.all });
      queryClient.invalidateQueries({ queryKey: ['payments'] }); // balances
    },
  });
}

/** One bill, with the house, room, family and period, for the printable bill page. */
export function useBill(id) {
  return useQuery({
    queryKey: [...billingKeys.all, 'bill', id],
    queryFn: () => billingApi.getBill(id),
    enabled: Boolean(id),
  });
}

/** Families whose bill was not made although its due date has passed. */
export function useMissingBills() {
  return useQuery({
    queryKey: [...billingKeys.all, 'overdue'],
    queryFn: billingApi.getOverdue,
  });
}

/** Deletes a family's newest bill (and its meter reading); billing screens refresh. */
export function useDeleteBill() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: billingApi.deleteBill,
    // Refresh the lists, but not the deleted bill itself (it would just come back 404).
    onSuccess: () =>
      queryClient.invalidateQueries({
        // balances (payments) and billing lists, but not the deleted bill itself
        predicate: ({ queryKey }) =>
          queryKey[0] === 'payments' || (queryKey[0] === billingKeys.all[0] && queryKey[2] !== 'bill'),
      }),
  });
}

import { useMutation, useQueryClient } from '@tanstack/react-query';
import * as moveOutApi from './api';

/** A mutation, not a query: it is run on "Check settlement", with the form's values. */
export function useSettlementPreview(tenancyId) {
  return useMutation({ mutationFn: (body) => moveOutApi.previewSettlement(tenancyId, body) });
}

/**
 * Move-out touches almost everything: the room, bills, the family's account,
 * the tenants lists and the dashboard. It is rare, so simply refresh all.
 */
export function useMoveOut(tenancyId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (body) => moveOutApi.moveOut(tenancyId, body),
    onSuccess: () => queryClient.invalidateQueries(),
  });
}

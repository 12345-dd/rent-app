import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as tenanciesApi from './api';

export const tenancyKeys = {
  all: ['tenancies'],
  list: (status) => ['tenancies', 'list', status],
  detail: (id) => ['tenancies', id],
  idProof: (tenantId, uploadedAt) => ['tenants', tenantId, 'id-proof', uploadedAt],
};

/** Everyone living in the houses now (active + on notice). */
export function useTenancies(status = 'active,notice') {
  return useQuery({ queryKey: tenancyKeys.list(status), queryFn: () => tenanciesApi.getTenancies(status) });
}

export function useTenancy(id) {
  return useQuery({ queryKey: tenancyKeys.detail(id), queryFn: () => tenanciesApi.getTenancy(id) });
}

/**
 * Move-in changes a room's status, so the houses screens are refreshed too
 * (their query keys start with 'houses').
 */
export function useMoveIn() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: tenanciesApi.moveIn,
    onSuccess: (tenancy) => {
      queryClient.setQueryData(tenancyKeys.detail(tenancy._id), tenancy);
      queryClient.invalidateQueries({ queryKey: ['houses'] });
      queryClient.invalidateQueries({ queryKey: tenancyKeys.all });
    },
  });
}

export function useUpdateTenant(tenantId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload) => tenanciesApi.updateTenant(tenantId, payload),
    // The name and phone also appear on the rooms grid and the tenants list.
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: tenancyKeys.all });
      queryClient.invalidateQueries({ queryKey: ['houses'] });
    },
  });
}

/**
 * The ID photo as a Blob. `uploadedAt` is part of the key, so a replaced photo
 * is fetched again. Not kept in memory after the viewer closes (gcTime 0):
 * it's private data.
 */
export function useIdProofFile(tenantId, uploadedAt, enabled) {
  return useQuery({
    queryKey: tenancyKeys.idProof(tenantId, uploadedAt),
    queryFn: () => tenanciesApi.getIdProof(tenantId),
    enabled,
    staleTime: Infinity,
    gcTime: 0,
  });
}

/**
 * Rent terms change what the billing screens show (rent, rent month, due
 * date), so those are refreshed too, along with the rooms grid.
 */
export function useUpdateTenancy(tenancyId) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (changes) => tenanciesApi.updateTenancy(tenancyId, changes),
    onSuccess: (tenancy) => {
      queryClient.setQueryData(tenancyKeys.detail(tenancyId), tenancy);
      queryClient.invalidateQueries({ queryKey: tenancyKeys.all });
      queryClient.invalidateQueries({ queryKey: ['houses'] });
      queryClient.invalidateQueries({ queryKey: ['billing'] });
      queryClient.invalidateQueries({ queryKey: ['payments'] }); // old dues change the balance
    },
  });
}

/** Everyone who has moved out. */
export function usePastTenancies() {
  return useTenancies('closed');
}

/**
 * A notice changes the room's colour, the billing sheet (no regular bill for
 * the month they leave in) and the dashboard, so all of those refresh.
 */
function useNoticeMutation(tenancyId, mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: (tenancy) => {
      queryClient.setQueryData(tenancyKeys.detail(tenancyId), tenancy);
      for (const key of [tenancyKeys.all, ['houses'], ['billing'], ['payments'], ['dashboard']]) {
        queryClient.invalidateQueries({ queryKey: key });
      }
    },
  });
}

export function useGiveNotice(tenancyId) {
  return useNoticeMutation(tenancyId, (body) => tenanciesApi.giveNotice(tenancyId, body));
}

export function useCancelNotice(tenancyId) {
  return useNoticeMutation(tenancyId, () => tenanciesApi.cancelNotice(tenancyId));
}

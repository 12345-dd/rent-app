import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import * as housesApi from './api';

/**
 * Query keys all start with 'houses', so invalidating ['houses'] after any
 * change refreshes the list, the house detail and its rooms (room counts on
 * the list change when a room is added, for example).
 */
export const houseKeys = {
  all: ['houses'],
  detail: (id) => ['houses', id],
  rooms: (id) => ['houses', id, 'rooms'],
};

export function useHouses() {
  return useQuery({ queryKey: houseKeys.all, queryFn: housesApi.getHouses });
}

export function useHouse(id) {
  return useQuery({ queryKey: houseKeys.detail(id), queryFn: () => housesApi.getHouse(id) });
}

export function useRooms(houseId) {
  return useQuery({ queryKey: houseKeys.rooms(houseId), queryFn: () => housesApi.getRooms(houseId) });
}

/** Mutation that refreshes every houses query when it succeeds. */
function useHousesMutation(mutationFn) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: houseKeys.all }),
  });
}

/** Creates a house, or updates it when `id` is given. */
export function useSaveHouse(id) {
  return useHousesMutation((data) =>
    id ? housesApi.updateHouse(id, data) : housesApi.createHouse(data),
  );
}

export function useDeleteHouse() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: housesApi.deleteHouse,
    // Drop the deleted house's cached detail/rooms instead of refetching them (they'd 404).
    onSuccess: (_data, id) => {
      queryClient.removeQueries({ queryKey: houseKeys.detail(id) });
      queryClient.invalidateQueries({ queryKey: houseKeys.all, exact: true });
    },
  });
}

/** Creates a room, or updates it when `id` is given. */
export function useSaveRoom(id) {
  return useHousesMutation((data) => (id ? housesApi.updateRoom(id, data) : housesApi.createRoom(data)));
}

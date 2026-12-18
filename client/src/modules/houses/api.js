import { api } from '../../shared/api/client';

// One function per endpoint. Money values are paise, as the server expects.

export const getHouses = () => api.get('/houses');
export const getHouse = (id) => api.get(`/houses/${id}`);
export const createHouse = (data) => api.post('/houses', data);
export const updateHouse = (id, data) => api.patch(`/houses/${id}`, data);
export const deleteHouse = (id) => api.delete(`/houses/${id}`);

export const getRooms = (houseId) => api.get(`/houses/${houseId}/rooms`);
export const createRoom = (data) => api.post('/rooms', data);
export const updateRoom = (id, data) => api.patch(`/rooms/${id}`, data);

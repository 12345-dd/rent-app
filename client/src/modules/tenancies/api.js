import { api } from '../../shared/api/client';

export const moveIn = (data) => api.post('/tenancies/move-in', data);

export const getTenancies = (status) => api.get('/tenancies', { params: { status } });
export const getTenancy = (id) => api.get(`/tenancies/${id}`);

export const updateTenant = (id, changes) => api.patch(`/tenants/${id}`, changes);

/** Rent terms: start date, rent, due day, notice period, starting meter reading, old dues. */
export const updateTenancy = (id, changes) => api.patch(`/tenancies/${id}`, changes);

/** Notice: record or change it ({ noticeDate, lastDate }), or cancel it. */
export const giveNotice = (id, body) => api.post(`/tenancies/${id}/notice`, body);
export const cancelNotice = (id) => api.delete(`/tenancies/${id}/notice`);

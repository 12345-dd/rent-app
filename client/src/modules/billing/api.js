import { api } from '../../shared/api/client';

// Money values are paise, as the server expects.

export const getSheet = (house, month) => api.get('/billing/sheet', { params: { house, month } });
export const previewBills = (body) => api.post('/billing/preview', body);
export const generateBills = (body) => api.post('/billing/generate', body);
export const getBills = (month, house) => api.get('/bills', { params: { month, house } });
export const getBill = (id) => api.get(`/bills/${id}`);
export const getOverdue = () => api.get('/billing/overdue');
export const deleteBill = (id) => api.delete(`/bills/${id}`);

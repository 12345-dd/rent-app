import { api } from '../../shared/api/client';

// Money values are paise, as the server expects.

export const recordPayment = (body) => api.post('/payments', body);
export const deletePayment = (id) => api.delete(`/payments/${id}`);
export const getPayments = (month) => api.get('/payments', { params: { month } });
export const getLedger = (tenancyId) => api.get(`/payments/ledger/${tenancyId}`);
export const getRentStatus = () => api.get('/payments/status');

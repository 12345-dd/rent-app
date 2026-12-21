import { api } from '../../shared/api/client';

export const getDashboard = () => api.get('/dashboard');
export const getMonthlyReport = (month) => api.get('/dashboard/report', { params: { month } });

import { api } from '../../shared/api/client';

export const getDashboard = () => api.get('/dashboard');

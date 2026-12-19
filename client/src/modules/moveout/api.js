import { api } from '../../shared/api/client';

/** What the settlement would be: final bills, deductions, refund. Saves nothing. */
export const previewSettlement = (tenancyId, body) => api.post(`/tenancies/${tenancyId}/settlement-preview`, body);

/** Final bills + settlement + tenancy closed + room emptied, in one go. */
export const moveOut = (tenancyId, body) => api.post(`/tenancies/${tenancyId}/move-out`, body);

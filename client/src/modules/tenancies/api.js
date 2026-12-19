import { api } from '../../shared/api/client';

// Uploads can be slow on mobile data, so they get more time than normal requests.
const UPLOAD_TIMEOUT = 90_000;

/**
 * JSON + optional file as one multipart request: the JSON goes in a "data"
 * field, the file in "idPhoto" (what the server expects).
 */
function toFormData(data, idPhoto) {
  const form = new FormData();
  form.append('data', JSON.stringify(data));
  if (idPhoto) form.append('idPhoto', idPhoto);
  return form;
}

export const moveIn = ({ data, idPhoto }) =>
  api.post('/tenancies/move-in', toFormData(data, idPhoto), { timeout: UPLOAD_TIMEOUT });

export const getTenancies = (status) => api.get('/tenancies', { params: { status } });
export const getTenancy = (id) => api.get(`/tenancies/${id}`);

export const updateTenant = (id, { data, idPhoto }) =>
  api.patch(`/tenants/${id}`, toFormData(data, idPhoto), { timeout: UPLOAD_TIMEOUT });

/** The ID photo as a Blob. It needs the login token, so a plain <img src> can't load it. */
export const getIdProof = (tenantId) =>
  api.get(`/tenants/${tenantId}/id-proof`, { responseType: 'blob', timeout: UPLOAD_TIMEOUT });

/** Rent terms: start date, rent, due day, notice period, starting meter reading, old dues. */
export const updateTenancy = (id, changes) => api.patch(`/tenancies/${id}`, changes);

/** Notice: record or change it ({ noticeDate, lastDate }), or cancel it. */
export const giveNotice = (id, body) => api.post(`/tenancies/${id}/notice`, body);
export const cancelNotice = (id) => api.delete(`/tenancies/${id}/notice`);

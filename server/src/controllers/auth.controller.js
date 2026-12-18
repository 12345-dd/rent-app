import * as authService from '../services/auth.service.js';

/**
 * Controllers stay thin: read the (already validated) request, call a service,
 * send the response. All successful responses have the shape { success: true, data }.
 */

export async function login(req, res) {
  const result = await authService.login(req.body);
  res.json({ success: true, data: result });
}

export function me(req, res) {
  res.json({ success: true, data: { user: req.user } });
}

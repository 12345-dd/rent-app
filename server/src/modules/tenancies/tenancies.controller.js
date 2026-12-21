import * as service from './tenancies.service.js';

// Thin controllers: read the validated request, call the service, send { success, data }.

export async function moveIn(req, res) {
  const tenancy = await service.moveIn(req.body, req.user);
  res.status(201).json({ success: true, data: tenancy });
}

export async function list(req, res) {
  res.json({ success: true, data: await service.listTenancies(req.query) });
}

export async function get(req, res) {
  res.json({ success: true, data: await service.getTenancy(req.params.id) });
}

export async function updateTenant(req, res) {
  res.json({ success: true, data: await service.updateTenant(req.params.id, req.body) });
}

export async function updateTenancy(req, res) {
  res.json({ success: true, data: await service.updateTenancy(req.params.id, req.body) });
}

export async function giveNotice(req, res) {
  res.json({ success: true, data: await service.giveNotice(req.params.id, req.body) });
}

export async function cancelNotice(req, res) {
  res.json({ success: true, data: await service.cancelNotice(req.params.id) });
}

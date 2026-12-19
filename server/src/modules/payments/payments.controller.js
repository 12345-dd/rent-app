import * as service from './payments.service.js';

// Thin controllers: read the validated request, call the service, send { success, data }.

export async function record(req, res) {
  res.status(201).json({ success: true, data: await service.recordPayment(req.body, req.user) });
}

export async function list(req, res) {
  res.json({ success: true, data: await service.listPayments(req.query) });
}

export async function remove(req, res) {
  res.json({ success: true, data: await service.deletePayment(req.params.id) });
}

export async function ledger(req, res) {
  res.json({ success: true, data: await service.getLedger(req.params.tenancyId) });
}

export async function status(_req, res) {
  res.json({ success: true, data: await service.listRentStatus() });
}

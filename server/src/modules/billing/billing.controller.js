import * as service from './billing.service.js';

// Thin controllers: read the validated request, call the service, send { success, data }.

export async function sheet(req, res) {
  res.json({ success: true, data: await service.getSheet(req.query) });
}

export async function preview(req, res) {
  res.json({ success: true, data: await service.previewBills(req.body) });
}

export async function generate(req, res) {
  res.status(201).json({ success: true, data: await service.generateBills(req.body, req.user) });
}

export async function list(req, res) {
  res.json({ success: true, data: await service.listBills(req.query) });
}

export async function get(req, res) {
  res.json({ success: true, data: await service.getBill(req.params.id) });
}

export async function overdue(_req, res) {
  res.json({ success: true, data: await service.listMissingBills() });
}

export async function remove(req, res) {
  res.json({ success: true, data: await service.deleteBill(req.params.id) });
}

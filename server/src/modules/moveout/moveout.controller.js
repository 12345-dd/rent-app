import * as service from './moveout.service.js';

// Thin controllers: read the validated request, call the service, send { success, data }.

export async function preview(req, res) {
  res.json({ success: true, data: await service.previewSettlement(req.params.id, req.body) });
}

export async function moveOut(req, res) {
  res.json({ success: true, data: await service.moveOut(req.params.id, req.body, req.user) });
}

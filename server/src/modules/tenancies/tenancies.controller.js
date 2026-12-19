import * as service from './tenancies.service.js';

// Thin controllers: read the validated request, call the service, send { success, data }.

export async function moveIn(req, res) {
  const tenancy = await service.moveIn(req.body, req.file, req.user);
  res.status(201).json({ success: true, data: tenancy });
}

export async function list(req, res) {
  res.json({ success: true, data: await service.listTenancies(req.query) });
}

export async function get(req, res) {
  res.json({ success: true, data: await service.getTenancy(req.params.id) });
}

export async function updateTenant(req, res) {
  res.json({ success: true, data: await service.updateTenant(req.params.id, req.body, req.file) });
}

/**
 * Streams the ID photo. This is the only way to see it: it is behind login
 * (like every route but /auth), and the headers stop browsers and proxies
 * from keeping a copy or treating the file as anything but its real type.
 */
export async function idProof(req, res) {
  const file = await service.getIdProofFile(req.params.id);
  res.set({
    'Content-Type': file.mimeType,
    'Content-Length': file.size,
    'Content-Disposition': 'inline',
    'Cache-Control': 'private, no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  file.stream.on('error', (err) => res.destroy(err));
  file.stream.pipe(res);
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

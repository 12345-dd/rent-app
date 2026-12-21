import * as service from './dashboard.service.js';

export async function get(_req, res) {
  res.json({ success: true, data: await service.getDashboard() });
}

export async function report(req, res) {
  res.json({ success: true, data: await service.getMonthlyReport(req.query.month) });
}

import mongoose from 'mongoose';

/**
 * GET /api/health: public, for UptimeRobot. A ping every 5 minutes keeps the
 * free Render server awake (it sleeps after 15 minutes without requests) and,
 * because it also pings MongoDB, keeps the free Atlas cluster active (Atlas
 * pauses free clusters that see no activity for weeks). It answers 503 if the
 * database can't be reached, so UptimeRobot also emails you when it is down.
 * No data is read or shown.
 */
export async function health(_req, res) {
  try {
    await mongoose.connection.db.admin().ping();
    res.set('Cache-Control', 'no-store').json({ success: true, data: { status: 'ok' } });
  } catch {
    res.status(503).set('Cache-Control', 'no-store').json({ success: false, message: 'Database not reachable' });
  }
}

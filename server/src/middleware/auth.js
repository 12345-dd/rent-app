import { User } from '../models/User.js';
import { verifyToken } from '../services/auth.service.js';
import { AppError } from '../utils/AppError.js';

/**
 * Requires a valid `Authorization: Bearer <token>` header.
 * On success, `req.user` is { id, name } and can be used for
 * receivedBy / enteredBy / createdBy on money-related records.
 *
 * We also look the user up in the database, not only trust the token, so that
 * deleting a user locks them out immediately even if their token has not
 * expired. With two users this extra query costs nothing noticeable.
 */
export async function requireAuth(req, _res, next) {
  const header = req.get('authorization') ?? '';
  const [scheme, token] = header.split(' ');

  if (scheme !== 'Bearer' || !token) {
    throw AppError.unauthorized('Please log in to continue');
  }

  const payload = verifyToken(token);
  const user = await User.findById(payload.sub).lean();
  if (!user) {
    throw AppError.unauthorized('This account no longer exists');
  }

  req.user = { id: user._id, name: user.name };
  next();
}

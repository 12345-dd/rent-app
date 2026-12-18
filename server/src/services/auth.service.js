import { createHash, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { AppError } from '../utils/AppError.js';

/** "  Mayur   PATIL " -> "mayur patil": the key used to match names. */
export function toNameKey(name) {
  return name.trim().replace(/\s+/g, ' ').toLowerCase();
}

/**
 * Compares the typed password with APP_PASSWORD in constant time.
 * A plain `===` stops at the first different character, so response time
 * leaks how much of a guess was right. Hashing both first gives two buffers
 * of equal length, which timingSafeEqual requires.
 */
function isAppPassword(candidate) {
  const a = createHash('sha256').update(candidate).digest();
  const b = createHash('sha256').update(env.APP_PASSWORD).digest();
  return timingSafeEqual(a, b);
}

export function signToken(user) {
  return jwt.sign({ sub: user._id.toString(), name: user.name }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN,
  });
}

/** Throws AppError(401) if the token is missing, expired, tampered with or malformed. */
export function verifyToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET);
  } catch {
    throw AppError.unauthorized('Your session has expired. Please log in again.');
  }
}

/**
 * Logs in with a name + the shared password and returns { token, user }.
 * A name used for the first time creates that person. The password is checked
 * first, so a wrong password never creates anyone.
 */
export async function login({ name, password }) {
  if (!isAppPassword(password)) {
    throw AppError.unauthorized('Wrong password');
  }

  // Find-or-create in one atomic step (an "upsert"). When nobody matches,
  // MongoDB creates the user from the filter (nameKey) plus `$setOnInsert`
  // (name). `$setOnInsert` is skipped for existing users, so their display
  // name is never overwritten by a different capitalisation.
  const user = await User.findOneAndUpdate(
    { nameKey: toNameKey(name) },
    { $setOnInsert: { name } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );

  return { token: signToken(user), user: user.toJSON() };
}

import { createHash, timingSafeEqual } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { User } from './user.model.js';
import { AppError } from '../../shared/errors/AppError.js';
import { toMatchKey } from '../../shared/utils/text.js';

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

/**
 * The allowed spelling of this name from APP_USERS, or null if this person
 * may not use the app. Matching ignores capitals and extra spaces.
 */
export function allowedUserName(name) {
  const key = toMatchKey(name);
  return env.APP_USERS.find((allowed) => toMatchKey(allowed) === key) ?? null;
}

/**
 * 'admin' for the names in APP_ADMINS, 'member' for everyone else. Read from
 * the settings on every request (not saved in the token or the database), so
 * changing APP_ADMINS and restarting takes effect at once.
 */
export function roleOf(name) {
  const key = toMatchKey(name);
  return env.APP_ADMINS.some((admin) => toMatchKey(admin) === key) ? 'admin' : 'member';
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
 * The person with this name, created the first time the name is used (at
 * login, or as "received by" on a payment, e.g. your father, who may never log in).
 *
 * Find-or-create in one atomic step (an "upsert"). When nobody matches,
 * MongoDB creates the user from the filter (nameKey) plus `$setOnInsert`
 * (name). `$setOnInsert` is skipped for existing users, so their display
 * name is never overwritten by a different capitalisation.
 */
export function findOrCreatePerson(name) {
  return User.findOneAndUpdate(
    { nameKey: toMatchKey(name) },
    { $setOnInsert: { name } },
    { upsert: true, returnDocument: 'after', runValidators: true },
  );
}

/**
 * GET /auth/people: the APP_USERS names, in the order they are listed, for the
 * "Received by" dropdown. Only logged-in users can see it (the login page
 * still asks for the name to be typed, so the names stay hidden there).
 */
export function listPeople() {
  return env.APP_USERS.map((name) => ({ name }));
}

/**
 * Logs in with a name + the shared password and returns { token, user }.
 * Only the names in APP_USERS can log in. A wrong name and a wrong password
 * get the same message, so a guesser can't tell which names are allowed.
 * Nobody is created unless both are right.
 */
export async function login({ name, password }) {
  const allowedName = allowedUserName(name);
  if (!isAppPassword(password) || !allowedName) {
    throw AppError.unauthorized('Wrong name or password');
  }

  // Saved with the spelling from APP_USERS, e.g. "papa" is shown as "Papa".
  const user = await findOrCreatePerson(allowedName);
  return { token: signToken(user), user: { ...user.toJSON(), role: roleOf(user.name) } };
}

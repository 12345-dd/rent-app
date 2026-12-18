import mongoose from 'mongoose';
import { supportsTransactions } from '../../config/db.js';

/**
 * Runs `work(session)` inside a MongoDB transaction when the database supports
 * it (Atlas), or directly when it does not (local standalone mongod).
 *
 * Services always pass `session` to every query, e.g.
 *   await Room.updateOne({ _id }, update, { session });
 * When there is no transaction, `session` is undefined and Mongoose ignores it,
 * so the same service code works in both places.
 *
 * Inside a transaction, either every write in `work` is saved or none is.
 * `withTransaction` also retries automatically on temporary conflicts.
 */
export async function runInTransaction(work) {
  if (!supportsTransactions()) {
    return work(undefined);
  }

  const session = await mongoose.startSession();
  try {
    let result;
    await session.withTransaction(async () => {
      result = await work(session);
    });
    return result;
  } finally {
    await session.endSession();
  }
}

import mongoose from 'mongoose';
import { env } from './env.js';

/**
 * Transactions only work on a replica set (every Atlas cluster is one) or a
 * sharded cluster, not on a plain local `mongod`.
 *
 * - Development on a local standalone mongod: allowed, with a warning.
 *   Move-in / move-out then run without a transaction (see utils/transaction.js).
 * - Production: transactions are required, so the server refuses to start.
 */
let transactionsSupported = false;

export function supportsTransactions() {
  return transactionsSupported;
}

async function detectTransactionSupport() {
  const hello = await mongoose.connection.db.admin().command({ hello: 1 });
  return Boolean(hello.setName) || hello.msg === 'isdbgrid';
}

export async function connectDB() {
  mongoose.set('strictQuery', true);
  // Give up after 10s instead of the default 30s, so a wrong URI is reported quickly.
  await mongoose.connect(env.MONGODB_URI, { serverSelectionTimeoutMS: 10_000 });

  transactionsSupported = await detectTransactionSupport();
  console.log(`MongoDB connected (${mongoose.connection.host}/${mongoose.connection.name})`);

  if (!transactionsSupported) {
    if (env.NODE_ENV === 'production') {
      throw new Error(
        'This MongoDB server does not support transactions. Use MongoDB Atlas (or a replica set) in production.',
      );
    }
    console.warn(
      'Warning: standalone MongoDB detected. Transactions are disabled; fine for local development only.',
    );
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
}

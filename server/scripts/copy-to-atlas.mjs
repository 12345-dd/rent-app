/**
 * Copies every collection (documents + indexes) from the database in
 * server/.env (MONGODB_URI, e.g. your local one) to TARGET_URI (e.g. Atlas).
 *
 *   PowerShell:  $env:TARGET_URI="mongodb+srv://..../rent-manager?retryWrites=true&w=majority"; npm run copy-to-atlas
 *   Git Bash:    TARGET_URI="mongodb+srv://..../rent-manager?retryWrites=true&w=majority" npm run copy-to-atlas
 *
 * The source is only read. The target must be empty, unless --replace is
 * given (then its collections are emptied first). Only database names and
 * counts are printed, never a connection string or password.
 */
import dotenv from 'dotenv';
import mongoose from 'mongoose';

dotenv.config({ quiet: true });

const sourceUri = process.env.MONGODB_URI;
const targetUri = process.env.TARGET_URI;
const replace = process.argv.includes('--replace');

if (!sourceUri || !targetUri) {
  console.error('Set MONGODB_URI (in server/.env) and TARGET_URI (in the terminal) first.');
  process.exit(1);
}
if (sourceUri === targetUri) {
  console.error('MONGODB_URI and TARGET_URI are the same database. Nothing to do.');
  process.exit(1);
}
// mongodb+srv://user:pass@host/<dbName>?... : without a name, MongoDB would use "test".
const dbNameOf = (uri) => new URL(uri.replace(/^mongodb(\+srv)?:\/\//, 'http://')).pathname.slice(1);
if (!dbNameOf(targetUri)) {
  console.error('TARGET_URI has no database name. Put it after the host: ...mongodb.net/rent-manager?...');
  process.exit(1);
}

const source = await mongoose.createConnection(sourceUri, { serverSelectionTimeoutMS: 10_000 }).asPromise();
const target = await mongoose.createConnection(targetUri, { serverSelectionTimeoutMS: 15_000 }).asPromise();
console.log(`Copying "${source.name}" -> "${target.name}"`);

try {
  const collections = (await source.db.listCollections({ type: 'collection' }).toArray()).filter(
    (c) => !c.name.startsWith('system.'),
  );

  const existing = await target.db.listCollections().toArray();
  let targetDocs = 0;
  for (const c of existing) targetDocs += await target.db.collection(c.name).countDocuments();
  if (targetDocs > 0 && !replace) {
    console.error(`The target already has ${targetDocs} documents. Nothing was copied.`);
    console.error('Run again with --replace to empty it first (only if you are sure).');
    process.exitCode = 1;
  } else {
    for (const { name } of collections) {
      const from = source.db.collection(name);
      const to = target.db.collection(name);
      if (replace) await to.deleteMany({});

      const docs = await from.find().toArray();
      if (docs.length) await to.insertMany(docs, { ordered: true });

      // Same indexes (unique ones matter), except the built-in _id index.
      const indexes = (await from.indexes()).filter((i) => i.name !== '_id_');
      for (const { key, name: indexName, v: _v, ns: _ns, ...options } of indexes) {
        await to.createIndex(key, { name: indexName, ...options });
      }

      const copied = await to.countDocuments();
      const ok = copied === docs.length ? 'ok' : 'MISMATCH';
      console.log(`  ${name.padEnd(16)} ${String(docs.length).padStart(5)} -> ${String(copied).padStart(5)}  ${ok}`);
      if (ok !== 'ok') process.exitCode = 1;
    }
    console.log(process.exitCode ? 'Finished with problems (see above).' : 'Done. Every collection matches.');
  }
} finally {
  await source.close();
  await target.close();
}

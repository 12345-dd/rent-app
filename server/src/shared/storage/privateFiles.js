import { randomUUID } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { mkdir, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from '../../config/env.js';

/**
 * Private file storage for ID proof photos.
 *
 * Files are saved on the server's disk, in a folder that is NOT served by
 * Express. The only way to see a file is an authenticated API route that
 * streams it (see the tenants routes), so there is never a public URL.
 *
 * Only this file knows where files live. Moving to Cloudinary (private,
 * signed URLs) at deploy time means rewriting these three functions; the
 * rest of the app only keeps the `key` they return.
 */

const SERVER_ROOT = fileURLToPath(new URL('../../../', import.meta.url));
const ROOT = path.resolve(SERVER_ROOT, env.UPLOAD_DIR);

// Keys look like "id-proofs/3f2b…-….jpg". Anything else is refused, so a
// key can never point outside the uploads folder (e.g. "../../.env").
const KEY_PATTERN = /^[a-z-]+\/[0-9a-f-]{36}\.(jpg|png|webp|pdf)$/;

function resolveKey(key) {
  if (!KEY_PATTERN.test(key)) throw new Error(`Invalid file key: ${key}`);
  return path.join(ROOT, key);
}

/** Saves bytes under a new random name and returns its key. */
export async function saveFile(folder, buffer, extension) {
  const key = `${folder}/${randomUUID()}.${extension}`;
  const filePath = resolveKey(key);
  await mkdir(path.dirname(filePath), { recursive: true });
  // 'wx' fails instead of overwriting, in the (practically impossible) case of a name clash.
  await writeFile(filePath, buffer, { flag: 'wx' });
  return key;
}

/** A readable stream of the file, or null if it no longer exists. */
export async function openFile(key) {
  const filePath = resolveKey(key);
  try {
    const { size } = await stat(filePath);
    return { stream: createReadStream(filePath), size };
  } catch (err) {
    if (err.code === 'ENOENT') return null;
    throw err;
  }
}

/** Deletes a file; a file that is already gone is not an error. */
export async function deleteFile(key) {
  if (!key) return;
  await rm(resolveKey(key), { force: true });
}

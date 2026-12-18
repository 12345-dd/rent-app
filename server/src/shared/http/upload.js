import multer from 'multer';
import { AppError } from '../errors/AppError.js';

export const MAX_UPLOAD_MB = 5;

/**
 * The file types we accept, recognised by their first bytes ("magic numbers").
 * The browser's declared type and the file name are easy to fake, the bytes
 * are not, so a renamed .exe or .html is rejected.
 */
const SIGNATURES = [
  { extension: 'jpg', mimeType: 'image/jpeg', matches: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff },
  { extension: 'png', mimeType: 'image/png', matches: (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) },
  { extension: 'webp', mimeType: 'image/webp', matches: (b) => b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' },
  { extension: 'pdf', mimeType: 'application/pdf', matches: (b) => b.toString('latin1', 0, 5) === '%PDF-' },
];

/** { extension, mimeType } of an uploaded photo or PDF, or a 400 error. */
export function detectFileType(buffer) {
  const type = buffer.length >= 12 && SIGNATURES.find((s) => s.matches(buffer));
  if (!type) throw AppError.badRequest('ID proof must be a photo (JPG, PNG, WebP) or a PDF');
  return { extension: type.extension, mimeType: type.mimeType };
}

// Kept in memory (at most 5 MB) and written to storage only after validation.
const parser = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_MB * 1024 * 1024, files: 1, fields: 5, fieldSize: 100 * 1024 },
});

const MULTER_MESSAGES = {
  LIMIT_FILE_SIZE: `The photo is too large. The limit is ${MAX_UPLOAD_MB} MB.`,
  LIMIT_FILE_COUNT: 'Send only one file',
  LIMIT_UNEXPECTED_FILE: 'Unexpected file field',
};

/**
 * Accepts either a normal JSON body, or a multipart form with:
 *   data      the same JSON, as text
 *   <field>   an optional file (the ID photo)
 * Afterwards `req.body` is the parsed JSON (ready for validate()) and
 * `req.file` is the file, if one was sent.
 */
export function jsonWithOptionalFile(field) {
  const single = parser.single(field);

  return (req, res, next) => {
    if (!req.is('multipart/form-data')) return next();

    single(req, res, (err) => {
      if (err instanceof multer.MulterError) {
        const status = err.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
        return next(new AppError(status, MULTER_MESSAGES[err.code] ?? err.message));
      }
      if (err) return next(err);

      try {
        req.body = JSON.parse(req.body?.data ?? '{}');
      } catch {
        return next(AppError.badRequest('The "data" field is not valid JSON'));
      }
      return next();
    });
  };
}

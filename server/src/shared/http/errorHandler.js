import mongoose from 'mongoose';
import { env } from '../../config/env.js';
import { AppError } from '../errors/AppError.js';

/** 404 for any /api route that does not exist. */
export function notFound(req, _res, next) {
  next(AppError.notFound(`Route not found: ${req.method} ${req.originalUrl}`));
}

/**
 * Turns known library errors into AppErrors with a friendly message.
 * Returns null for anything unexpected (a real bug).
 */
function toAppError(err) {
  if (err instanceof AppError) return err;

  // Bad ObjectId in a URL, e.g. /api/houses/abc
  if (err instanceof mongoose.Error.CastError) {
    return AppError.badRequest(`Invalid ${err.path}: ${err.value}`);
  }

  // Schema-level validation (a second safety net after Zod)
  if (err instanceof mongoose.Error.ValidationError) {
    const first = Object.values(err.errors)[0];
    return AppError.badRequest(first?.message ?? 'Invalid data');
  }

  // Unique index violation, e.g. a bill for the same tenancy + month
  if (err?.code === 11000) {
    const fields = Object.keys(err.keyValue ?? {}).join(', ');
    return AppError.conflict(`A record with the same ${fields || 'value'} already exists`);
  }

  // Malformed JSON body (thrown by express.json())
  if (err?.type === 'entity.parse.failed') {
    return AppError.badRequest('Request body is not valid JSON');
  }
  if (err?.type === 'entity.too.large') {
    return new AppError(413, 'Request body is too large');
  }

  return null;
}

/**
 * The one place that sends error responses. Every error, whether thrown in a
 * controller, a service or a middleware, ends up here and is answered as
 *   { success: false, message }
 * Express 5 forwards errors thrown in async handlers here automatically.
 */
// eslint-disable-next-line no-unused-vars -- Express recognises error handlers by their 4 arguments
export function errorHandler(err, req, res, _next) {
  const appError = toAppError(err);

  if (appError) {
    return res.status(appError.statusCode).json({ success: false, message: appError.message });
  }

  console.error(`[${req.method} ${req.originalUrl}]`, err);
  const message =
    env.NODE_ENV === 'production' ? 'Something went wrong. Please try again.' : err.message;
  return res.status(500).json({ success: false, message });
}

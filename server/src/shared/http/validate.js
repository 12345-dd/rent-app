import { AppError } from '../errors/AppError.js';

/**
 * Validates part of the request against a Zod schema.
 *
 *   router.post('/', validate(createHouseSchema), controller.create)
 *   router.get('/', validate(listQuerySchema, 'query'), controller.list)
 *
 * On success the parsed data replaces the original, so controllers receive
 * trimmed, type-converted values and unknown fields are stripped.
 * On failure we answer 400 with the first problem, e.g. "phone: Enter a valid ...".
 */
export function validate(schema, source = 'body') {
  return (req, _res, next) => {
    const result = schema.safeParse(req[source] ?? {});

    if (!result.success) {
      const issue = result.error.issues[0];
      const field = issue.path.join('.');
      throw AppError.badRequest(field ? `${field}: ${issue.message}` : issue.message);
    }

    // In Express 5, req.query and req.params are read-only getters, so we
    // define our own property on this request object instead of assigning.
    Object.defineProperty(req, source, {
      value: result.data,
      writable: true,
      enumerable: true,
      configurable: true,
    });
    next();
  };
}

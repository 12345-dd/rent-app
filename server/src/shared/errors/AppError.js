/**
 * An error we throw on purpose, with an HTTP status and a message that is safe
 * to show to the user. The central error handler sends these as-is.
 * Any other error is treated as a bug: logged, and answered with a generic 500.
 */
export class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }

  static badRequest(message = 'Bad request') {
    return new AppError(400, message);
  }

  static unauthorized(message = 'Please log in again') {
    return new AppError(401, message);
  }

  static notFound(message = 'Not found') {
    return new AppError(404, message);
  }

  static conflict(message = 'Conflict') {
    return new AppError(409, message);
  }
}

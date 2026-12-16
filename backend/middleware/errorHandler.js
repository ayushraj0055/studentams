export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route ${req.method} ${req.originalUrl} not found.`,
  });
}

const MYSQL_UNAVAILABLE_CODES = new Set([
  'ECONNREFUSED',
  'PROTOCOL_CONNECTION_LOST',
  'ER_ACCESS_DENIED_ERROR',
  'ER_BAD_DB_ERROR',
  'ER_NO_SUCH_TABLE',
]);

export function errorHandler(err, req, res, _next) {
  const isMysqlUnavailable = MYSQL_UNAVAILABLE_CODES.has(err.code);
  const statusCode =
    err.statusCode || (isMysqlUnavailable ? 503 : err.code === 'ER_DUP_ENTRY' ? 409 : 500);
  if (statusCode >= 500) {
    console.error('[StudentAMS API Error]', err);
  }
  res.status(statusCode).json({
    error: isMysqlUnavailable
      ? `MySQL database unavailable (${err.message}). Configure backend/.env and import schema.sql.`
      : err.message || 'An unexpected server error occurred.',
    code: isMysqlUnavailable ? 'MYSQL_UNAVAILABLE' : err.code || undefined,
  });
}

export function createHttpError(statusCode, message) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

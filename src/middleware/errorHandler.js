export function errorHandler(err, req, res, next) {
  let status = err.status || (err instanceof SyntaxError && 'body' in err ? 400 : 500);
  let message = err.message || 'Request failed';

  if (err.code === '23505') {
    status = 409;
    message = 'A record with this unique value already exists.';
  } else if (err.code === '23503') {
    status = 400;
    message = 'Selected genre does not exist.';
  }

  if (status >= 500) {
    console.error('Unexpected server error:', err);
    message = 'An unexpected error occurred.';
  }

  const response = {
    error: status === 500 ? 'Internal Server Error' : message,
    message,
    requestId: req.requestId
  };
  if (err.details) response.details = err.details;
  res.status(status).json(response);
}

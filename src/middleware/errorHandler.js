export function errorHandler(err, req, res, next) {
  const status = err.status || (err instanceof SyntaxError && 'body' in err ? 400 : 500);
  if (status >= 500) console.error('Unexpected server error:', err);
  const response = {
    error: status === 500 ? 'Internal Server Error' : (err.message || 'Request failed'),
    message: err.message || 'An unexpected error occurred.',
    requestId: req.requestId
  };
  if (err.details) response.details = err.details;
  res.status(status).json(response);
}

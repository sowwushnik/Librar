import { AppError } from '../utils/AppError.js';

export function notFound(req, res, next) {
  next(new AppError(404, req.path.startsWith('/api/')
    ? 'API route not found.'
    : 'The requested page does not exist.'));
}

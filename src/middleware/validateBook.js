import { AppError } from '../utils/AppError.js';

export function validateBookBody(mode) {
  return (req, res, next) => {
    if (!req.body || typeof req.body !== 'object' || Array.isArray(req.body)) {
      return next(new AppError(400, 'Request body must be a JSON object.'));
    }
    if (mode !== 'patch') {
      const required = ['title', 'author', 'year', 'genre_id', 'status'];
      const missing = required.filter(field => !Object.hasOwn(req.body, field));
      if (missing.length) {
        return next(new AppError(400, 'Validation failed', missing.map(field => ({
          field, message: `${field} is required.`
        }))));
      }
    }
    next();
  };
}

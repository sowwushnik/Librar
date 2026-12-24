import { Router } from 'express';
import * as controller from '../controllers/books.controller.js';
import { validateBookBody } from '../middleware/validateBook.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.route('/')
  .get(controller.list)
  .post(validateBookBody('create'), controller.create);
router.route('/:id')
  .get(controller.details)
  .put(validateBookBody('put'), controller.replace)
  .patch(validateBookBody('patch'), controller.patch)
  .delete(controller.remove);

router.all('/', (req, res, next) => next(new AppError(405, 'Method not allowed for this endpoint.')));
router.all('/:id', (req, res, next) => next(new AppError(405, 'Method not allowed for this endpoint.')));

export default router;

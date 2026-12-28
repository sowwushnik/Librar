import { Router } from 'express';
import * as controller from '../controllers/external.controller.js';
import { AppError } from '../utils/AppError.js';

const router = Router();
router.route('/').get(controller.search);
router.all('/', (req, res, next) => next(new AppError(405, 'Method not allowed for this endpoint.')));

export default router;

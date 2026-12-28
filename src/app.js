import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import booksRouter from './routes/books.routes.js';
import genresRouter from './routes/genres.routes.js';
import externalRouter from './routes/external.routes.js';
import { logger } from './middleware/logger.js';
import { notFound } from './middleware/notFound.js';
import { errorHandler } from './middleware/errorHandler.js';

const app = express();
const currentDir = path.dirname(fileURLToPath(import.meta.url));

app.use(express.json({ limit: '16kb' }));
app.use(logger);
app.use(express.static(path.join(currentDir, '../public')));
app.use('/api/books', booksRouter);
app.use('/api/genres', genresRouter);
app.use('/api/external', externalRouter);
app.use(notFound);
app.use(errorHandler);

export default app;

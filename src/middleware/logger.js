import { appendFile, mkdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { fileURLToPath } from 'node:url';

const directory = new URL('../../logs/', import.meta.url);
const logFile = new URL('requests.log', directory);

export function logger(req, res, next) {
  req.requestId = randomUUID();
  const started = Date.now();
  res.on('finish', () => {
    const line = `[${new Date().toISOString()}] ${req.requestId} ${req.method} ${req.originalUrl} ${res.statusCode} ${Date.now() - started}ms`;
    console.log(line);
    mkdir(directory, { recursive: true })
      .then(() => appendFile(logFile, line + '\\n'))
      .catch(error => console.error('Could not write request log:', error));
  });
  next();
}

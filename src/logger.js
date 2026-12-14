import { appendFile, mkdir } from 'node:fs/promises';

const directory = new URL('../logs/', import.meta.url);
const log = new URL('requests.log', directory);

export function logRequest(req, res) {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    const timestamp = `[${new Date().toISOString()}]`;
    const line = `${timestamp} ${req.method} ${req.url} ${res.statusCode} ${duration}ms`;
    console.log(line);
    mkdir(directory, { recursive: true })
      .then(() => appendFile(log, line + '\n'))
      .catch(error => console.error('Could not write request log:', error.message));
  });
}

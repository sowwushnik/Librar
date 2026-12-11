import { appendFile, mkdir } from 'node:fs/promises';

const directory = new URL('../logs/', import.meta.url);
const log = new URL('requests.log', directory);

export function logRequest(req, res) {
  res.once('close', () => {
    const status = res.writableFinished ? res.statusCode : 'aborted';
    const line = [new Date().toISOString(), req.method, req.url, status].join(' ');
    console.log(line);
    mkdir(directory, { recursive: true })
      .then(() => appendFile(log, line + '\n'))
      .catch(error => console.error('Could not write request log:', error.message));
  });
}

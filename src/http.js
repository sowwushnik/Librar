export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function json(res, status, value) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(value));
}

export async function readBook(req) {
  if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    throw new HttpError(415, 'Send the book as application/json.');
  }
  const chunks = [];
  let size = 0;
  for await (const chunk of req) {
    size += chunk.length;
    if (size > 16384) throw new HttpError(413, 'Book data exceeds 16 KiB.');
    chunks.push(chunk);
  }
  let value;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString('utf8'));
  } catch {
    throw new HttpError(400, 'The request must contain valid JSON.');
  }
  if (!value || Array.isArray(value) || typeof value !== 'object') {
    throw new HttpError(400, 'Expected a book object.');
  }
  const fields = {};
  for (const key of ['title', 'author', 'genre']) {
    const item = value[key];
    if (typeof item !== 'string' || !item.trim() || item.trim().length > 200) {
      throw new HttpError(400, key + ' must contain 1 to 200 characters.');
    }
    fields[key] = item.trim();
  }
  if (!Number.isInteger(value.year) || value.year < 1 || value.year > 9999) {
    throw new HttpError(400, 'Year must be an integer from 1 to 9999.');
  }
  if (!['toread', 'reading', 'finished'].includes(value.status)) {
    throw new HttpError(400, 'Status must be toread, reading or finished.');
  }
  if (value.favorite !== undefined && typeof value.favorite !== 'boolean') {
    throw new HttpError(400, 'Favorite must be true or false.');
  }
  return {
    ...fields,
    year: value.year,
    status: value.status,
    favorite: value.favorite ?? false
  };
}

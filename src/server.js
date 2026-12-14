import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { addBook, listBooks } from './store.js';
import { HttpError, json, readBook } from './http.js';
import { logRequest } from './logger.js';

const assets = new Map([
  ['/', ['index.html', 'text/html']],
  ['/about', ['about.html', 'text/html']],
  ['/app.js', ['app.js', 'text/javascript']],
  ['/style.css', ['style.css', 'text/css']]
]);

async function route(req, res) {
  const { pathname, searchParams } = new URL(req.url, 'http://localhost');
  const asset = assets.get(pathname);
  const collection = pathname === '/api/books';
  const detail = /^\/api\/books\/(\d+)$/.exec(pathname);
  if (!asset && !collection && !detail) {
    if (pathname.startsWith('/api')) {
      throw new HttpError(404, 'Route not found.');
    }
    res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
    return res.end('<h1>404 - Not Found</h1><p>The requested page does not exist.</p>');
  }
  const allowed = collection ? ['GET', 'POST'] : ['GET'];
  if (!allowed.includes(req.method)) {
    res.setHeader('Allow', allowed.join(', '));
    throw new HttpError(405, 'Method not allowed for this route.');
  }
  if (asset) {
    const content = await readFile(new URL('../public/' + asset[0], import.meta.url));
    res.writeHead(200, { 'Content-Type': asset[1] + '; charset=utf-8' });
    return res.end(content);
  }
  if (req.method === 'POST') {
    const book = await addBook(await readBook(req));
    res.setHeader('Location', '/api/books/' + book.id);
    return json(res, 201, book);
  }
  const books = await listBooks();
  if (detail) {
    const book = books.find(item => item.id === Number(detail[1]));
    if (!book) throw new HttpError(404, 'Book not found.');
    return json(res, 200, book);
  }
  const genre = searchParams.get('genre')?.trim().toLowerCase();
  return json(res, 200, genre ? books.filter(b => b.genre.toLowerCase() === genre) : books);
}

const server = createServer(async (req, res) => {
  logRequest(req, res);
  try {
    await route(req, res);
  } catch (error) {
    const expected = error instanceof HttpError;
    if (!expected) console.error(error);
    json(res, expected ? error.status : 500, {
      error: expected ? error.message : 'Internal server error.'
    });
  }
});

server.listen(Number(process.env.PORT || 3000), '127.0.0.1', () => {
  console.log('Personal Library Tracker at http://127.0.0.1:' + server.address().port);
});

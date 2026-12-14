import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';

const dataDir = new URL('../data/', import.meta.url);
const file = new URL('books.json', dataDir);
const temporary = new URL('books.tmp', dataDir);
let pending = Promise.resolve();

export async function listBooks() {
  try {
    const books = JSON.parse(await readFile(file, 'utf8'));
    if (!Array.isArray(books)) throw new Error('Invalid library file');
    return books;
  } catch (error) {
    if (error.code === 'ENOENT') {
      await mkdir(dataDir, { recursive: true });
      await writeFile(file, '[]\n');
      return [];
    }
    throw error;
  }
}

export function addBook(fields) {
  // Queue the whole read-modify-write cycle so concurrent adds keep both books.
  const operation = pending.then(async () => {
    const books = await listBooks();
    const id = books.reduce((max, book) => Math.max(max, book.id), 0) + 1;
    const book = { id, ...fields };
    books.push(book);
    await writeFile(temporary, JSON.stringify(books, null, 2) + '\n');
    await rename(temporary, file);
    return book;
  });
  pending = operation.catch(() => {});
  return operation;
}

import { readFile, rename, writeFile } from 'node:fs/promises';

const file = new URL('../data/books.json', import.meta.url);
const temporary = new URL('../data/books.tmp', import.meta.url);
let pending = Promise.resolve();

export async function listBooks() {
  let data;

  try {
    data = await readFile(file, 'utf8');
  } catch (error) {
    if (error.code === 'ENOENT') {
      await writeFile(file, '[]\n');
      return [];
    }
    throw error;
  }

  const books = JSON.parse(data);

  if (!Array.isArray(books)) {
    throw new Error('Invalid library file');
  }

  return books;
}

export function addBook(fields) {
  const operation = pending.then(async () => {
    const books = await listBooks();
    const id = books.reduce((max, book) => Math.max(max, book.id), 0) + 1;
    const book = { id, ...fields };
    books.push(book);
    await writeFile(temporary, JSON.stringify(books, null, 2) + '\n');
    await rename(temporary, file);
    return book;
  });
  pending = operation.catch(() => { });
  return operation;
}

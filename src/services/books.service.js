import { readAll, saveChange } from '../repositories/books.repository.js';
import { AppError } from '../utils/AppError.js';

const allowedStatuses = ['toread', 'reading', 'finished'];
const textFields = ['title', 'author', 'genre'];

function validateBook(data, partial = false) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    throw new AppError(400, 'Request body must be a book object.');
  }
  if (Object.hasOwn(data, 'id')) throw new AppError(400, 'The id field is protected.');
  const errors = [];
  for (const field of textFields) {
    if (!partial || Object.hasOwn(data, field)) {
      if (typeof data[field] !== 'string' || !data[field].trim() || data[field].trim().length > 200) {
        errors.push({ field, message: `${field} must contain 1 to 200 characters.` });
      }
    }
  }
  if (!partial || Object.hasOwn(data, 'year')) {
    if (!Number.isInteger(data.year) || data.year < 1 || data.year > 9999) {
      errors.push({ field: 'year', message: 'Year must be an integer from 1 to 9999.' });
    }
  }
  if (!partial || Object.hasOwn(data, 'status')) {
    if (!allowedStatuses.includes(data.status)) {
      errors.push({ field: 'status', message: 'Status must be toread, reading or finished.' });
    }
  }
  if (Object.hasOwn(data, 'favorite') && typeof data.favorite !== 'boolean') {
    errors.push({ field: 'favorite', message: 'Favorite must be true or false.' });
  }
  const allowed = [...textFields, 'year', 'status', 'favorite'];
  for (const key of Object.keys(data)) {
    if (!allowed.includes(key)) errors.push({ field: key, message: 'Unknown field.' });
  }
  if (errors.length) throw new AppError(400, 'Validation failed', errors);
  const cleaned = {};
  for (const key of allowed) {
    if (Object.hasOwn(data, key)) cleaned[key] = typeof data[key] === 'string' ? data[key].trim() : data[key];
  }
  return cleaned;
}

export async function getBooks(query) {
  let books = await readAll();
  const { genre, search, sort = 'title', order = 'asc', page = '1', limit = '10' } = query;
  if (!['title', 'author', 'year'].includes(sort)) throw new AppError(400, 'sort must be title, author or year.');
  if (!['asc', 'desc'].includes(order)) throw new AppError(400, 'order must be asc or desc.');
  const pageNum = Number(page), limitNum = Number(limit);
  if (!Number.isInteger(pageNum) || pageNum < 1) throw new AppError(400, 'page must be a positive integer.');
  if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > 100) throw new AppError(400, 'limit must be an integer from 1 to 100.');

  if (genre) books = books.filter(b => b.genre.toLowerCase() === String(genre).trim().toLowerCase());
  if (query.status) {
    if (!allowedStatuses.includes(String(query.status))) throw new AppError(400, 'status must be toread, reading or finished.');
    books = books.filter(b => b.status === query.status);
  }
  if (search) {
    const term = String(search).trim().toLowerCase();
    books = books.filter(b => [b.title, b.author, b.genre].some(v => v.toLowerCase().includes(term)));
  }
  books.sort((a, b) => {
    const left = a[sort], right = b[sort];
    const comparison = typeof left === 'string' ? left.localeCompare(right, undefined, { sensitivity: 'base' }) : left - right;
    return order === 'asc' ? comparison : -comparison;
  });
  const totalItems = books.length;
  const totalPages = Math.ceil(totalItems / limitNum);
  const data = books.slice((pageNum - 1) * limitNum, pageNum * limitNum);
  return { data, pagination: { page: pageNum, limit: limitNum, totalItems, totalPages } };
}

export async function getBook(id) {
  const book = (await readAll()).find(item => item.id === id);
  if (!book) throw new AppError(404, `Book with ID ${id} does not exist.`);
  return book;
}

export async function createBook(body) {
  const fields = validateBook(body);
  if (!Object.hasOwn(fields, 'favorite')) fields.favorite = false;
  return saveChange(records => {
    const id = records.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const book = { id, ...fields };
    records.push(book);
    return book;
  });
}

export async function replaceBook(id, body) {
  const fields = validateBook(body);
  return saveChange(records => {
    const index = records.findIndex(item => item.id === id);
    if (index < 0) throw new AppError(404, `Book with ID ${id} does not exist.`);
    const book = { id, ...fields, favorite: fields.favorite ?? false };
    records[index] = book;
    return book;
  });
}

export async function updateBook(id, body) {
  const fields = validateBook(body, true);
  if (!Object.keys(fields).length) throw new AppError(400, 'Provide at least one field to update.');
  return saveChange(records => {
    const index = records.findIndex(item => item.id === id);
    if (index < 0) throw new AppError(404, `Book with ID ${id} does not exist.`);
    const book = { ...records[index], ...fields, id };
    const { id: ignoredId, ...bookFields } = book;
    const complete = validateBook(bookFields);
    records[index] = { id, ...complete };
    return records[index];
  });
}

export async function deleteBook(id) {
  return saveChange(records => {
    const index = records.findIndex(item => item.id === id);
    if (index < 0) throw new AppError(404, `Book with ID ${id} does not exist.`);
    records.splice(index, 1);
  });
}

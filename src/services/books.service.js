import * as booksRepo from '../repositories/books.repository.js';
import { AppError } from '../utils/AppError.js';

const statuses = ['toread', 'reading', 'finished'];
const textFields = ['title', 'author'];
const allowedFields = ['title', 'author', 'year', 'genre_id', 'status', 'favorite'];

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
  if (!partial || Object.hasOwn(data, 'genre_id')) {
    if (!Number.isInteger(data.genre_id) || data.genre_id < 1) {
      errors.push({ field: 'genre_id', message: 'Genre must be a valid genre ID.' });
    }
  }
  if (!partial || Object.hasOwn(data, 'status')) {
    if (!statuses.includes(data.status)) {
      errors.push({ field: 'status', message: 'Status must be toread, reading or finished.' });
    }
  }
  if (Object.hasOwn(data, 'favorite') && typeof data.favorite !== 'boolean') {
    errors.push({ field: 'favorite', message: 'Favorite must be true or false.' });
  }
  for (const key of Object.keys(data)) {
    if (!allowedFields.includes(key)) errors.push({ field: key, message: 'Unknown field.' });
  }
  if (errors.length) throw new AppError(400, 'Validation failed', errors);

  const cleaned = {};
  for (const key of allowedFields) {
    if (Object.hasOwn(data, key)) {
      cleaned[key] = typeof data[key] === 'string' ? data[key].trim() : data[key];
    }
  }
  return cleaned;
}

export async function getBooks(query) {
  const { genre, status, search, sort = 'title', order = 'asc', page = '1', limit = '10' } = query;
  if (!['title', 'author', 'year'].includes(sort)) throw new AppError(400, 'sort must be title, author or year.');
  if (!['asc', 'desc'].includes(order)) throw new AppError(400, 'order must be asc or desc.');

  const pageNum = Number(page);
  const limitNum = Number(limit);
  if (!Number.isInteger(pageNum) || pageNum < 1) throw new AppError(400, 'page must be a positive integer.');
  if (!Number.isInteger(limitNum) || limitNum < 1 || limitNum > 100) throw new AppError(400, 'limit must be an integer from 1 to 100.');

  if (status && !statuses.includes(String(status))) {
    throw new AppError(400, 'status must be toread, reading or finished.');
  }

  const books = await booksRepo.findAll({
    genre: genre ? String(genre).trim() : '',
    status: status ? String(status) : '',
    search: search ? String(search).trim() : ''
  });

  books.sort((a, b) => {
    const left = a[sort];
    const right = b[sort];
    const cmp = typeof left === 'string'
      ? left.localeCompare(right, undefined, { sensitivity: 'base' })
      : left - right;
    return order === 'asc' ? cmp : -cmp;
  });

  const totalItems = books.length;
  const totalPages = Math.ceil(totalItems / limitNum);
  const data = books.slice((pageNum - 1) * limitNum, pageNum * limitNum);
  return { data, pagination: { page: pageNum, limit: limitNum, totalItems, totalPages } };
}

export async function getBook(id) {
  const book = await booksRepo.findById(id);
  if (!book) throw new AppError(404, `Book with ID ${id} does not exist.`);
  return book;
}

export async function createBook(body) {
  const fields = validateBook(body);
  if (!Object.hasOwn(fields, 'favorite')) fields.favorite = false;
  return booksRepo.create(fields);
}

export async function replaceBook(id, body) {
  const fields = validateBook(body);
  if (!Object.hasOwn(fields, 'favorite')) fields.favorite = false;
  const book = await booksRepo.update(id, fields);
  if (!book) throw new AppError(404, `Book with ID ${id} does not exist.`);
  return book;
}

export async function updateBook(id, body) {
  const fields = validateBook(body, true);
  if (!Object.keys(fields).length) throw new AppError(400, 'Provide at least one field to update.');
  const book = await booksRepo.update(id, fields);
  if (!book) throw new AppError(404, `Book with ID ${id} does not exist.`);
  return book;
}

export async function deleteBook(id) {
  const deleted = await booksRepo.remove(id);
  if (!deleted) throw new AppError(404, `Book with ID ${id} does not exist.`);
}

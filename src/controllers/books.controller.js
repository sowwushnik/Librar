import * as service from '../services/books.service.js';

const parseId = (value) => {
  const id = Number(value);
  if (!Number.isSafeInteger(id) || id < 1) {
    const error = new Error('Book ID must be a positive integer.');
    error.status = 400;
    throw error;
  }
  return id;
};

export async function list(req, res) {
  res.status(200).json(await service.getBooks(req.query));
}
export async function details(req, res) {
  res.status(200).json(await service.getBook(parseId(req.params.id)));
}
export async function create(req, res) {
  const book = await service.createBook(req.body);
  res.location(`/api/books/${book.id}`).status(201).json(book);
}
export async function replace(req, res) {
  res.status(200).json(await service.replaceBook(parseId(req.params.id), req.body));
}
export async function patch(req, res) {
  res.status(200).json(await service.updateBook(parseId(req.params.id), req.body));
}
export async function remove(req, res) {
  await service.deleteBook(parseId(req.params.id));
  res.status(204).send();
}

import * as externalService from '../services/external.service.js';

export async function search(req, res) {
  const results = await externalService.searchBooks(req.query.query);
  res.status(200).json(results);
}

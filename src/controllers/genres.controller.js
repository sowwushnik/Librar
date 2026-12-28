import * as genresService from '../services/genres.service.js';

export async function list(req, res) {
  res.status(200).json(await genresService.getGenres());
}

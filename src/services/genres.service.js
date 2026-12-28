import * as genresRepo from '../repositories/genres.repository.js';

export function getGenres() {
  return genresRepo.findAll();
}

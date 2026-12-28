import { AppError } from '../utils/AppError.js';

export async function searchBooks(query) {
  const term = typeof query === 'string' ? query.trim() : '';
  if (!term) {
    throw new AppError(400, 'Query parameter is required.');
  }

  const baseUrl = process.env.OPEN_LIBRARY_URL || 'https://openlibrary.org/search.json';
  const url = `${baseUrl}?q=${encodeURIComponent(term)}&limit=5`;

  let res;
  try {
    res = await fetch(url, { signal: AbortSignal.timeout(8000) });
  } catch {
    throw new AppError(502, 'External book service is unavailable.');
  }

  if (!res.ok) {
    throw new AppError(502, 'External book service returned an error.');
  }

  const data = await res.json();
  const docs = Array.isArray(data.docs) ? data.docs : [];
  if (!docs.length) {
    throw new AppError(404, `No external books found for "${term}".`);
  }

  return docs.slice(0, 5).map((doc) => ({
    title: doc.title || 'Untitled',
    author: Array.isArray(doc.author_name) ? doc.author_name[0] : 'Unknown',
    year: doc.first_publish_year ?? null,
    editions: doc.edition_count ?? 0
  }));
}

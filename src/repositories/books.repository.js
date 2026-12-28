import { pool } from '../../config/db.js';

const baseSelect = `
  SELECT b.id, b.title, b.author, b.year, b.genre_id, g.name AS genre, b.status, b.favorite
  FROM books b
  JOIN genres g ON g.id = b.genre_id
`;

const bookCols = ['title', 'author', 'year', 'genre_id', 'status', 'favorite'];

export async function findAll({ genre, status, search } = {}) {
  const where = [];
  const params = [];

  if (genre) {
    params.push(genre);
    where.push(`LOWER(g.name) = LOWER($${params.length})`);
  }
  if (status) {
    params.push(status);
    where.push(`b.status = $${params.length}`);
  }
  if (search) {
    params.push(`%${search}%`);
    const p = `$${params.length}`;
    where.push(`(b.title ILIKE ${p} OR b.author ILIKE ${p} OR g.name ILIKE ${p})`);
  }

  const filterSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const { rows } = await pool.query(`${baseSelect} ${filterSql} ORDER BY b.id`, params);
  return rows;
}

export async function findById(id) {
  const { rows } = await pool.query(`${baseSelect} WHERE b.id = $1`, [id]);
  return rows[0] ?? null;
}

export async function create({ title, author, year, genre_id, status, favorite }) {
  const sql = `
    WITH inserted AS (
      INSERT INTO books (title, author, year, genre_id, status, favorite)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    )
    SELECT i.id, i.title, i.author, i.year, i.genre_id, g.name AS genre, i.status, i.favorite
    FROM inserted i
    JOIN genres g ON g.id = i.genre_id
  `;
  const { rows } = await pool.query(sql, [title, author, year, genre_id, status, favorite]);
  return rows[0];
}

export async function update(id, fields) {
  const keys = bookCols.filter((col) => Object.hasOwn(fields, col));
  if (!keys.length) return findById(id);

  const sets = keys.map((col, idx) => `${col} = $${idx + 1}`);
  const params = [...keys.map((col) => fields[col]), id];

  const sql = `
    WITH updated AS (
      UPDATE books
      SET ${sets.join(', ')}
      WHERE id = $${params.length}
      RETURNING *
    )
    SELECT u.id, u.title, u.author, u.year, u.genre_id, g.name AS genre, u.status, u.favorite
    FROM updated u
    JOIN genres g ON g.id = u.genre_id
  `;
  const { rows } = await pool.query(sql, params);
  return rows[0] ?? null;
}

export async function remove(id) {
  const { rowCount } = await pool.query('DELETE FROM books WHERE id = $1', [id]);
  return rowCount > 0;
}

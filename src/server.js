import app from './app.js';
import { pool } from '../config/db.js';

const PORT = Number(process.env.PORT || 3000);

pool.query('SELECT NOW()')
  .then((res) => console.log('PostgreSQL connected:', res.rows[0].now))
  .catch((err) => console.error('PostgreSQL connection error:', err.message));

app.listen(PORT, '127.0.0.1', () => {
  console.log(`Personal Library Tracker at http://127.0.0.1:${PORT}`);
});

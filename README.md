# Personal Library Tracker

A full-stack Express and PostgreSQL web application for organizing a personal book collection and discovering new books via the Open Library API.

## Features

- Full CRUD for books (`GET`, `POST`, `PUT`, `PATCH`, `DELETE`) stored in PostgreSQL
- Relational schema with `genres` and `books` tables (`ON DELETE RESTRICT`)
- SQL-based filtering (`genre`, `status`) and search (`title`, `author`, `genre`), plus sorting and pagination
- Genre dropdown loaded dynamically from `GET /api/genres`
- Server-side integration with the Open Library API (`GET /api/external?query=...`)
- Centralized PostgreSQL and HTTP error handling (`23505` → `409`, `23503` → `400`, unexpected errors → `500`)
- Request logging to the terminal and `logs/requests.log`

## Database ER Diagram

```mermaid
erDiagram
    genres ||--o{ books : "has"
    genres {
        integer id PK "GENERATED ALWAYS AS IDENTITY"
        varchar(100) name UK "NOT NULL, UNIQUE"
    }
    books {
        integer id PK "GENERATED ALWAYS AS IDENTITY"
        varchar(200) title "NOT NULL"
        varchar(200) author "NOT NULL"
        integer year "NOT NULL, CHECK (1..9999)"
        integer genre_id FK "NOT NULL, ON DELETE RESTRICT"
        varchar(20) status "NOT NULL, CHECK (toread|reading|finished)"
        boolean favorite "NOT NULL, DEFAULT FALSE"
    }
```

**Delete behavior (`ON DELETE RESTRICT`):** If someone tries to delete a genre that still has books referencing it, PostgreSQL blocks the deletion with a foreign key error. This prevents accidental loss of books or orphaned records with an invalid `genre_id`.

## Project Structure

- `config/db.js` — PostgreSQL connection pool
- `db/schema.sql` — `CREATE TABLE` definitions for `genres` and `books`
- `db/seed.sql` — initial seed data (9 genres and 20 books)
- `src/app.js` — Express app setup and route mounting
- `src/server.js` — startup DB check and HTTP server
- `src/repositories/` — parameterized SQL queries (`books.repository.js`, `genres.repository.js`)
- `src/services/` — business logic and external API fetch (`books.service.js`, `genres.service.js`, `external.service.js`)
- `src/controllers/` — HTTP request handlers (`books.controller.js`, `genres.controller.js`, `external.controller.js`)
- `src/routes/` — Express routers (`books.routes.js`, `genres.routes.js`, `external.routes.js`)
- `src/middleware/` — validation, logging, 404, and error handling
- `public/` — frontend HTML, CSS, and JavaScript

## Setup & Running

1. Install dependencies:

   ```bash
   npm install
   ```

2. Create a `.env` file based on `.env.example` and set your PostgreSQL password:

   ```env
   PORT=3000
   DATABASE_URL=postgres://postgres:your_password@localhost:5432/library
   OPEN_LIBRARY_URL=https://openlibrary.org/search.json
   ```

3. Create an empty database named `library` in PostgreSQL, then run the schema and seed scripts:

   ```bash
   psql -U postgres -d library -f db/schema.sql
   psql -U postgres -d library -f db/seed.sql
   ```

4. Start the server:

   ```bash
   npm start
   ```

   Or run in watch mode:

   ```bash
   npm run dev
   ```

5. Open `http://127.0.0.1:3000` in your browser.

## API Endpoints

### Books
- `GET /api/books` — list books (supports `genre`, `status`, `search`, `sort`, `order`, `page`, `limit`)
- `GET /api/books/:id` — get one book by ID
- `POST /api/books` — create a book (`title`, `author`, `year`, `genre_id`, `status`, optional `favorite`)
- `PUT /api/books/:id` — replace a book
- `PATCH /api/books/:id` — partially update a book
- `DELETE /api/books/:id` — delete a book

### Genres
- `GET /api/genres` — list all genres (`id`, `name`)

### External API
- `GET /api/external?query=hobbit` — search Open Library via the server (`title`, `author`, `year`, `editions`)

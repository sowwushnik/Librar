# Personal Library Tracker

A simple Node.js web application for tracking books in a personal library without external frameworks.

## Features

- View all books in the collection
- Filter books by genre
- Add new books with validation
- Request logging to the terminal and `logs/requests.log`
- Asynchronous JSON file storage in `data/books.json`

## Project Structure

- `src/server.js` — HTTP server and route handling
- `src/store.js` — asynchronous reading and writing of `data/books.json`
- `src/http.js` — JSON response helper and request body validation
- `src/logger.js` — request logging to console and file
- `data/books.json` — book records
- `public/` — frontend HTML, CSS, and JavaScript
- `logs/requests.log` — request log file

## Running the Project

Start the server:

```bash
npm start
```

Start in watch mode for development:

```bash
npm run dev
```

Open `http://127.0.0.1:3000` in your browser.

## API Endpoints

- `GET /api/books` — get all books
- `GET /api/books?genre=Fantasy` — filter books by genre
- `GET /api/books/:id` — get one book by ID
- `POST /api/books` — add a new book (`title`, `author`, `year`, `genre`, `status`, optional `favorite`)

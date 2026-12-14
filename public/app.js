const el = id => document.getElementById(id);
const filter = el('filter');
const dialog = document.querySelector('dialog');
const form = el('form');
const labels = { toread: 'To read', reading: 'Reading', finished: 'Finished' };
const colors = ['#485f75', '#885640', '#697454', '#986a46', '#5c716c', '#866574'];
let latest = 0;

async function api(path, options) {
  const response = await fetch(path, options);
  const data = await response.json();
  if (!response.ok) throw new Error(data.error);
  return data;
}

function span(className, text) {
  const node = document.createElement('span');
  node.className = className;
  node.textContent = text;
  return node;
}

async function refresh() {
  const version = ++latest;
  const query = new URLSearchParams();
  if (filter.value) query.set('genre', filter.value);
  try {
    const url = query.toString() ? '/api/books?' + query : '/api/books';
    const books = await api(url);
    if (version !== latest) return;
    if (!filter.value) {
      const genres = [...new Set(books.map(book => book.genre))].sort();
      filter.replaceChildren(new Option('All genres', ''), ...genres.map(g => new Option(g, g)));
      el('genres').replaceChildren(...genres.map(g => new Option(g, g)));
    }
    el('books').replaceChildren(...books.map(book => {
      const row = document.createElement('li');
      const cover = span('book', '');
      cover.style.setProperty('--cover', colors[(book.id - 1) % colors.length]);
      const info = document.createElement('div');
      info.append(
        span('title', book.title),
        span('meta', book.author + ' · ' + book.year),
        span(
          book.favorite ? 'favorite' : 'not-favorite',
          book.favorite ? '★' : '☆'
        )
      );
      row.append(cover, info, span('genre', book.genre), span('badge ' + book.status, labels[book.status]));
      return row;
    }));
    el('count').textContent = '(' + books.length + ')';
    el('notice').textContent = books.length ? '' : 'No books match this collection.';
  } catch (error) {
    if (version === latest) el('notice').textContent = error.message;
  }
}

filter.addEventListener('change', refresh);
el('open').onclick = () => { el('error').textContent = ''; dialog.showModal(); };
el('cancel').onclick = () => dialog.close();
form.onsubmit = async event => {
  event.preventDefault();
  const book = Object.fromEntries(new FormData(form));
  book.year = Number(book.year);
  el('save').disabled = true;
  try {
    await api('/api/books', {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(book)
    });
    form.reset();
    dialog.close();
    filter.value = '';
    await refresh();
  } catch (error) {
    el('error').textContent = error.message;
  } finally {
    el('save').disabled = false;
  }
};
refresh();

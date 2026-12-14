const el = id => document.getElementById(id);
const filter = el('filter');
const favToggle = el('fav-toggle');
const addDialog = el('add-dialog');
const detailsDialog = el('details-dialog');
const form = el('form');

const shelvesConfig = [
  { key: 'reading', title: 'Currently reading' },
  { key: 'toread', title: 'To read' },
  { key: 'finished', title: 'Finished' }
];
const labels = { toread: 'To read', reading: 'Reading', finished: 'Finished' };
const colors = ['#485f75', '#885640', '#697454', '#986a46', '#5c716c', '#866574'];

let latest = 0;
let activeShelf = 'all';
let favoritesOnly = false;
let currentBooks = [];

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

function createBookCard(book, index) {
  const card = document.createElement('button');
  card.type = 'button';
  card.className = 'book-card';
  card.style.setProperty('--cover', colors[(book.id - 1) % colors.length]);
  card.style.setProperty('--i', index);
  card.title = 'Click to view book details';

  const top = document.createElement('div');
  top.className = 'book-card-top';
  const star = span('star' + (book.favorite ? ' is-fav' : ''), book.favorite ? '★' : '☆');
  top.append(span('genre-tag', book.genre), star);

  card.append(
    top,
    span('title', book.title),
    span('meta', book.author + ' · ' + book.year)
  );

  card.addEventListener('click', () => openBookDetails(book.id));
  return card;
}

function renderShelves() {
  const visible = favoritesOnly ? currentBooks.filter(b => b.favorite) : currentBooks;
  const targetShelves = activeShelf === 'all'
    ? shelvesConfig
    : shelvesConfig.filter(s => s.key === activeShelf);

  const shelfNodes = targetShelves.map(shelf => {
    const booksOnShelf = visible.filter(book => book.status === shelf.key);

    const section = document.createElement('section');
    section.className = 'shelf';

    const header = document.createElement('div');
    header.className = 'shelf-header';

    const titleWrap = document.createElement('div');
    titleWrap.className = 'shelf-title-wrap';
    const heading = document.createElement('h3');
    heading.className = 'shelf-title';
    heading.textContent = shelf.title;
    titleWrap.append(heading, span('badge ' + shelf.key, labels[shelf.key]));

    header.append(titleWrap, span('shelf-count', booksOnShelf.length + ' books'));
    section.append(header);

    const row = document.createElement('div');
    row.className = 'shelf-row';
    if (booksOnShelf.length) {
      row.append(...booksOnShelf.map((book, idx) => createBookCard(book, idx)));
    } else {
      const empty = document.createElement('p');
      empty.className = 'shelf-empty';
      empty.textContent = 'No books on this shelf yet.';
      row.append(empty);
    }

    const ledge = document.createElement('div');
    ledge.className = 'shelf-ledge';

    section.append(row, ledge);
    return section;
  });

  el('shelves').replaceChildren(...shelfNodes);
  el('count').textContent = '(' + visible.length + ')';
  el('notice').textContent = visible.length ? '' : 'No books match the selected filters.';
}

async function openBookDetails(id) {
  try {
    const book = await api('/api/books/' + id);
    const content = el('details-content');

    const header = document.createElement('div');
    header.className = 'details-header';

    const cover = document.createElement('div');
    cover.className = 'details-cover';
    cover.style.setProperty('--cover', colors[(book.id - 1) % colors.length]);

    const info = document.createElement('div');
    const title = document.createElement('h2');
    title.className = 'details-title';
    title.textContent = book.title;
    const author = document.createElement('p');
    author.className = 'details-author';
    author.textContent = 'by ' + book.author;
    info.append(title, author);
    header.append(cover, info);

    const meta = document.createElement('div');
    meta.className = 'details-meta';

    const items = [
      ['Year', String(book.year)],
      ['Genre', book.genre],
      ['Status', labels[book.status]],
      ['Favorite', book.favorite ? '★ Yes' : '☆ No']
    ];
    for (const [label, value] of items) {
      const box = document.createElement('div');
      box.append(span('', label), document.createTextNode(value));
      meta.append(box);
    }

    const actions = document.createElement('div');
    actions.className = 'actions';

    const genreBtn = document.createElement('button');
    genreBtn.type = 'button';
    genreBtn.className = 'secondary-btn';
    genreBtn.textContent = 'Show all ' + book.genre;
    genreBtn.onclick = () => {
      filter.value = book.genre;
      detailsDialog.close();
      refresh();
    };

    const closeBtn = document.createElement('button');
    closeBtn.type = 'button';
    closeBtn.textContent = 'Close';
    closeBtn.onclick = () => detailsDialog.close();

    actions.append(genreBtn, closeBtn);
    content.replaceChildren(header, meta, actions);
    detailsDialog.showModal();
  } catch (error) {
    el('notice').textContent = error.message;
  }
}

async function refresh() {
  const version = ++latest;
  const query = new URLSearchParams();
  if (filter.value) query.set('genre', filter.value);

  try {
    const url = query.toString() ? '/api/books?' + query : '/api/books';
    const books = await api(url);
    if (version !== latest) return;

    currentBooks = books;
    if (!filter.value) {
      const genres = [...new Set(books.map(book => book.genre))].sort();
      filter.replaceChildren(new Option('All genres', ''), ...genres.map(g => new Option(g, g)));
      el('genres').replaceChildren(...genres.map(g => new Option(g, g)));
    }

    renderShelves();
  } catch (error) {
    if (version === latest) el('notice').textContent = error.message;
  }
}

filter.addEventListener('change', refresh);

favToggle.addEventListener('click', () => {
  favoritesOnly = !favoritesOnly;
  favToggle.setAttribute('aria-pressed', String(favoritesOnly));
  renderShelves();
});

for (const tab of document.querySelectorAll('.tab')) {
  tab.addEventListener('click', () => {
    activeShelf = tab.dataset.shelf;
    for (const item of document.querySelectorAll('.tab')) {
      item.classList.toggle('active', item === tab);
    }
    renderShelves();
  });
}

el('open').onclick = () => {
  el('error').textContent = '';
  addDialog.showModal();
};

el('cancel').onclick = () => addDialog.close();

detailsDialog.addEventListener('click', event => {
  if (event.target === detailsDialog) detailsDialog.close();
});

form.onsubmit = async event => {
  event.preventDefault();
  const data = new FormData(form);
  const book = {
    title: data.get('title'),
    author: data.get('author'),
    year: Number(data.get('year')),
    genre: data.get('genre'),
    status: data.get('status'),
    favorite: data.get('favorite') === 'on'
  };

  el('save').disabled = true;
  try {
    await api('/api/books', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(book)
    });
    form.reset();
    addDialog.close();
    filter.value = '';
    await refresh();
  } catch (error) {
    el('error').textContent = error.message;
  } finally {
    el('save').disabled = false;
  }
};

refresh();

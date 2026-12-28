const el = id => document.getElementById(id);
const labels = { toread: 'To read', reading: 'Reading', finished: 'Finished' };
const shelves = [{key:'reading',title:'Currently reading'},{key:'toread',title:'To read'},{key:'finished',title:'Finished'}];
const colors = ['#485f75','#885640','#697454','#986a46','#5c716c','#866574'];
let activeShelf='all', favoritesOnly=false, currentPage=1, totalPages=1, editingId=null, currentBooks=[], slideDirection='';

async function api(path, options={}) {
  const response = await fetch(path, options);
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || data.error || 'Request failed');
  return data;
}
function span(className, text) { const node=document.createElement('span'); node.className=className; node.textContent=text; return node; }
function queryString(page = 1, limit = 100) {
  const params=new URLSearchParams();
  if(el('search').value.trim()) params.set('search',el('search').value.trim());
  if(el('filter').value) params.set('genre',el('filter').value);
  if(activeShelf!=='all') params.set('status',activeShelf);
  params.set('sort',el('sort').value); params.set('order',el('order').value);
  params.set('page',page); params.set('limit',limit);
  return params.toString();
}
function createBookCard(book,index) {
  const card=document.createElement('button'); card.type='button'; card.className='book-card';
  card.style.setProperty('--cover',colors[(book.id-1)%colors.length]); card.style.setProperty('--i',index);
  const top=document.createElement('div'); top.className='book-card-top';
  top.append(span('genre-tag',book.genre),span('star'+(book.favorite?' is-fav':''),book.favorite?'★':'☆'));
  card.append(top,span('title',book.title),span('meta',`${book.author} · ${book.year}`));
  card.addEventListener('click',()=>openDetails(book.id)); return card;
}
function buildShelfRow(books, extraClass = '') {
  const row = document.createElement('div');
  row.className = 'shelf-row' + (extraClass ? ' ' + extraClass : '');
  if (books.length) row.append(...books.map(createBookCard));
  else {
    const empty = document.createElement('p');
    empty.className = 'shelf-empty';
    empty.textContent = 'No books on this shelf.';
    row.append(empty);
  }
  return row;
}
function createShelfSection(shelf, books, rowClass = '') {
  const section = document.createElement('section');
  section.className = 'shelf';
  section.dataset.shelf = shelf.key;
  const header = document.createElement('div');
  header.className = 'shelf-header';
  const titleWrap = document.createElement('div');
  titleWrap.className = 'shelf-title-wrap';
  const heading = document.createElement('h3');
  heading.className = 'shelf-title';
  heading.textContent = shelf.title;
  titleWrap.append(heading, span('badge ' + shelf.key, labels[shelf.key]));
  header.append(titleWrap, span('shelf-count', `${books.length} books`));
  const viewport = document.createElement('div');
  viewport.className = 'shelf-viewport';
  const row = buildShelfRow(books, rowClass);
  if (rowClass) {
    row.addEventListener('animationend', () => {
      row.classList.remove('is-sliding', 'slide-next', 'slide-prev');
    }, { once: true });
  }
  viewport.append(row);
  const ledge = document.createElement('div');
  ledge.className = 'shelf-ledge';
  section.append(header, viewport, ledge);
  return section;
}
function render() {
  const perShelfLimit = Math.max(1, Number(el('limit').value) || 6);
  const visible = favoritesOnly ? currentBooks.filter(b => b.favorite) : currentBooks;
  const targetShelves = activeShelf === 'all' ? shelves : shelves.filter(s => s.key === activeShelf);
  const shelfGroups = targetShelves.map(shelf => ({
    ...shelf,
    all: visible.filter(b => b.status === shelf.key)
  }));

  totalPages = Math.max(1, ...shelfGroups.map(g => Math.ceil(g.all.length / perShelfLimit)));
  if (currentPage > totalPages) currentPage = totalPages;

  const start = (currentPage - 1) * perShelfLimit;
  const nonEmptyShelves = shelfGroups
    .map(g => ({ ...g, books: g.all.slice(start, start + perShelfLimit) }))
    .filter(g => g.books.length > 0);

  const container = el('shelves');
  const existingByKey = new Map(
    [...container.querySelectorAll('.shelf')].map(node => [node.dataset.shelf, node])
  );

  if (slideDirection && existingByKey.size > 0) {
    const keepKeys = new Set(nonEmptyShelves.map(s => s.key));
    for (const [key, node] of existingByKey) {
      if (!keepKeys.has(key)) node.remove();
    }

    nonEmptyShelves.forEach((shelf, index) => {
      const existing = existingByKey.get(shelf.key);
      if (!existing) {
        const created = createShelfSection(shelf, shelf.books, `no-pop slide-${slideDirection}`);
        const refNode = container.children[index] || null;
        container.insertBefore(created, refNode);
        return;
      }
      existing.querySelector('.shelf-count').textContent = `${shelf.books.length} books`;
      const viewport = existing.querySelector('.shelf-viewport');
      viewport.querySelectorAll('.is-leaving').forEach(node => node.remove());
      const oldRow = viewport.querySelector('.shelf-row');
      if (oldRow) {
        oldRow.classList.remove('slide-next', 'slide-prev');
        oldRow.classList.add('no-pop', 'is-leaving', `leave-${slideDirection}`);
        const removeOld = () => oldRow.remove();
        oldRow.addEventListener('animationend', removeOld, { once: true });
        setTimeout(removeOld, 450);
      }
      const newRow = buildShelfRow(shelf.books, `no-pop slide-${slideDirection}`);
      newRow.addEventListener('animationend', () => {
        newRow.classList.remove('slide-next', 'slide-prev');
      }, { once: true });
      viewport.append(newRow);
    });
  } else {
    container.replaceChildren(
      ...nonEmptyShelves.map(shelf => createShelfSection(shelf, shelf.books))
    );
  }

  const shownCount = nonEmptyShelves.reduce((sum, g) => sum + g.books.length, 0);
  slideDirection = '';
  el('count').textContent = `(${shownCount} on this page)`;
  el('notice').textContent = shownCount ? '' : 'No books match the selected filters.';
  el('page-info').textContent = `Page ${currentPage} of ${totalPages}`;
  el('previous').disabled = currentPage <= 1;
  el('next').disabled = currentPage >= totalPages;
}
async function loadGenres() {
  const genres = await api('/api/genres');
  const selected = el('filter').value;
  el('filter').replaceChildren(new Option('All genres', ''), ...genres.map(g => new Option(g.name, g.name)));
  el('filter').value = selected;
  el('genre-select').replaceChildren(...genres.map(g => new Option(g.name, g.id)));
}
async function refresh() {
  try {
    await loadGenres();
    const first = await api('/api/books?' + queryString(1, 100));
    let allBooks = first.data;
    for (let p = 2; p <= first.pagination.totalPages; p++) {
      const next = await api('/api/books?' + queryString(p, 100));
      allBooks = allBooks.concat(next.data);
    }
    currentBooks = allBooks;
    render();
  } catch(error) { el('notice').textContent=error.message; }
}
async function openDetails(id) {
  try {
    const book=await api('/api/books/'+id), content=el('details-content');
    const title=document.createElement('h2'); title.textContent=book.title;
    const author=document.createElement('p'); author.textContent=`by ${book.author}`;
    const details=document.createElement('p'); details.textContent=`${book.year} · ${book.genre} · ${labels[book.status]} · ${book.favorite?'★ Favorite':'Not a favorite'}`;
    const actions=document.createElement('div'); actions.className='actions';
    const edit=document.createElement('button'); edit.textContent='Edit'; edit.onclick=()=>openEdit(book);
    const del=document.createElement('button'); del.textContent='Delete'; del.className='secondary-btn'; del.onclick=()=>removeBook(book.id);
    const close=document.createElement('button'); close.textContent='Close'; close.onclick=()=>el('details-dialog').close();
    actions.append(edit,del,close); content.replaceChildren(title,author,details,actions); el('details-dialog').showModal();
  } catch(error) { el('notice').textContent=error.message; }
}
function openEdit(book) {
  editingId=book.id; const form=el('form');
  el('form-title').textContent='Edit book'; el('error').textContent='';
  for(const key of ['title','author','year','genre_id','status']) form.elements[key].value=book[key];
  form.elements.favorite.checked=book.favorite;
  el('details-dialog').close(); el('add-dialog').showModal();
}
async function removeBook(id) {
  if(!confirm('Are you sure you want to delete this book?')) return;
  try { await api('/api/books/'+id,{method:'DELETE'}); el('details-dialog').close(); if(currentPage>1&&currentBooks.length===1)currentPage--; await refresh(); }
  catch(error) { el('notice').textContent=error.message; }
}
function resetForm() { editingId=null; el('form').reset(); el('form-title').textContent='Add a book'; el('error').textContent=''; }
el('open').onclick=()=>{resetForm();el('add-dialog').showModal();};
el('cancel').onclick=()=>el('add-dialog').close();
el('form').onsubmit=async event=>{
  event.preventDefault(); const data=new FormData(el('form'));
  const book={title:data.get('title'),author:data.get('author'),year:Number(data.get('year')),genre_id:Number(data.get('genre_id')),status:data.get('status'),favorite:data.get('favorite')==='on'};
  el('save').disabled=true;
  try {
    await api(editingId?'/api/books/'+editingId:'/api/books',{method:editingId?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(book)});
    el('add-dialog').close(); resetForm(); currentPage=1; await refresh();
  } catch(error) { el('error').textContent=error.message; }
  finally { el('save').disabled=false; }
};
for(const id of ['search','filter','sort','order','limit']) el(id).addEventListener(id==='search'?'input':'change',()=>{currentPage=1;refresh();});
for(const tab of document.querySelectorAll('.tab')) tab.onclick=()=>{activeShelf=tab.dataset.shelf;currentPage=1;document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t===tab));refresh();};
el('fav-toggle').onclick=()=>{favoritesOnly=!favoritesOnly;currentPage=1;el('fav-toggle').setAttribute('aria-pressed',String(favoritesOnly));render();};
el('details-dialog').addEventListener('click',e=>{if(e.target===el('details-dialog'))el('details-dialog').close();});
refresh();
el('previous').onclick=()=>{
  if(currentPage>1){
    slideDirection='prev';
    currentPage--;
    render();
  }
};
el('next').onclick=()=>{
  if(currentPage<totalPages){
    slideDirection='next';
    currentPage++;
    render();
  }
};
el('external-form').onsubmit=async event=>{
  event.preventDefault();
  const q=el('external-query').value.trim();
  const errEl=el('external-error');
  const resEl=el('external-results');
  errEl.textContent='';
  resEl.replaceChildren();
  el('external-btn').disabled=true;
  try {
    const items=await api('/api/external?query='+encodeURIComponent(q));
    resEl.replaceChildren(...items.map(item=>{
      const card=document.createElement('div');
      card.className='external-item';
      const title=document.createElement('strong');
      title.textContent=item.title;
      const meta=document.createElement('span');
      meta.textContent=`${item.author} · ${item.year ?? 'n/a'} · ${item.editions} editions`;
      card.append(title,meta);
      return card;
    }));
  } catch(error) {
    errEl.textContent=error.message;
  } finally {
    el('external-btn').disabled=false;
  }
};

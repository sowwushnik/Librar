const el = id => document.getElementById(id);
const labels = { toread: 'To read', reading: 'Reading', finished: 'Finished' };
const shelves = [{key:'reading',title:'Currently reading'},{key:'toread',title:'To read'},{key:'finished',title:'Finished'}];
const colors = ['#485f75','#885640','#697454','#986a46','#5c716c','#866574'];
let activeShelf='all', favoritesOnly=false, currentPage=1, totalPages=1, editingId=null, currentBooks=[];

async function api(path, options={}) {
  const response = await fetch(path, options);
  if (response.status === 204) return null;
  const data = await response.json();
  if (!response.ok) throw new Error(data.message || data.error || 'Request failed');
  return data;
}
function span(className, text) { const node=document.createElement('span'); node.className=className; node.textContent=text; return node; }
function queryString() {
  const params=new URLSearchParams();
  if(el('search').value.trim()) params.set('search',el('search').value.trim());
  if(el('filter').value) params.set('genre',el('filter').value);
  if(activeShelf!=='all') params.set('status',activeShelf);
  params.set('sort',el('sort').value); params.set('order',el('order').value);
  params.set('page',currentPage); params.set('limit',el('limit').value);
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
function render() {
  const visible=favoritesOnly?currentBooks.filter(b=>b.favorite):currentBooks;
  const sections=(activeShelf==='all'?shelves:shelves.filter(s=>s.key===activeShelf)).map(shelf=>{
    const section=document.createElement('section'); section.className='shelf';
    const header=document.createElement('div'); header.className='shelf-header';
    const titleWrap=document.createElement('div'); titleWrap.className='shelf-title-wrap';
    const heading=document.createElement('h3'); heading.className='shelf-title'; heading.textContent=shelf.title;
    titleWrap.append(heading,span('badge '+shelf.key,labels[shelf.key]));
    header.append(titleWrap,span('shelf-count',`${visible.filter(b=>b.status===shelf.key).length} books`));
    const row=document.createElement('div'); row.className='shelf-row';
    const books=visible.filter(b=>b.status===shelf.key);
    if(books.length) row.append(...books.map(createBookCard));
    else { const empty=document.createElement('p'); empty.className='shelf-empty'; empty.textContent='No books on this shelf.'; row.append(empty); }
    const ledge=document.createElement('div'); ledge.className='shelf-ledge'; section.append(header,row,ledge); return section;
  });
  el('shelves').replaceChildren(...sections);
  el('count').textContent=`(${visible.length} on this page)`;
  el('notice').textContent=visible.length?'':'No books match the selected filters.';
  el('page-info').textContent=`Page ${currentPage} of ${Math.max(totalPages,1)}`;
  el('previous').disabled=currentPage<=1; el('next').disabled=currentPage>=totalPages;
}
async function refresh() {
  try {
    const result=await api('/api/books?'+queryString());
    currentBooks=result.data; totalPages=result.pagination.totalPages;
    const genres=[...new Set((await api('/api/books?limit=100')).data.map(b=>b.genre))].sort();
    const selected=el('filter').value;
    el('filter').replaceChildren(new Option('All genres',''),...genres.map(g=>new Option(g,g)));
    el('filter').value=selected;
    el('genres').replaceChildren(...genres.map(g=>new Option(g,g)));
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
  for(const key of ['title','author','year','genre','status']) form.elements[key].value=book[key];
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
  const book={title:data.get('title'),author:data.get('author'),year:Number(data.get('year')),genre:data.get('genre'),status:data.get('status'),favorite:data.get('favorite')==='on'};
  el('save').disabled=true;
  try {
    await api(editingId?'/api/books/'+editingId:'/api/books',{method:editingId?'PUT':'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(book)});
    el('add-dialog').close(); resetForm(); currentPage=1; await refresh();
  } catch(error) { el('error').textContent=error.message; }
  finally { el('save').disabled=false; }
};
for(const id of ['search','filter','sort','order','limit']) el(id).addEventListener(id==='search'?'input':'change',()=>{currentPage=1;refresh();});
for(const tab of document.querySelectorAll('.tab')) tab.onclick=()=>{activeShelf=tab.dataset.shelf;currentPage=1;document.querySelectorAll('.tab').forEach(t=>t.classList.toggle('active',t===tab));refresh();};
el('fav-toggle').onclick=()=>{favoritesOnly=!favoritesOnly;el('fav-toggle').setAttribute('aria-pressed',String(favoritesOnly));render();};
el('previous').onclick=()=>{if(currentPage>1){currentPage--;refresh();}};
el('next').onclick=()=>{if(currentPage<totalPages){currentPage++;refresh();}};
el('details-dialog').addEventListener('click',e=>{if(e.target===el('details-dialog'))el('details-dialog').close();});
refresh();

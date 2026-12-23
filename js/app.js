(() => {
'use strict';
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const slug = s => String(s).toLowerCase().replace(/&/g,'and').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
const page = document.body.dataset.page;
const PAL = ['#6E2A2A','#1F3B3A','#B5651D','#2F4B3A','#1E2D4A','#7A6A4F','#3A3A3C','#8C3B2E','#4A5D6E','#A38B5E'];
const isDark = h => { const n = parseInt(h.slice(1), 16); return (0.299*(n>>16) + 0.587*(n>>8&255) + 0.114*(n&255)) < 140; };
const get = p => fetch(p, {cache:'no-cache'}).then(r => { if (!r.ok) throw new Error(p); return r.json(); });
const link = b => 'book.html?b=' + encodeURIComponent(b.slug);

const cover = b => b.cover
  ? `<img src="${esc(b.cover)}" alt="Cover of ${esc(b.title)}" width="600" height="900" loading="lazy">`
  : `<div class="ph" role="img" aria-label="Cover of ${esc(b.title)}" style="background:${b._c};color:${isDark(b._c)?'#F6F3EC':'#161616'}"><span class="ph-t">${esc(b.title)}</span><span class="ph-m">MAIIO DIGITAL</span></div>`;
const buy = (b, cls) => `<a class="${cls}" href="${esc(b.amazonUrl || 'https://www.amazon.com/')}" target="_blank" rel="noopener noreferrer">Buy on Amazon</a>`;
const tag = b => b.sample ? '<span class="tag">Sample listing</span>' : '';
const item = b => `<article class="item"><a class="cv" href="${link(b)}">${cover(b)}</a><p class="meta">${esc(b._cat)}${tag(b)}</p><h3><a href="${link(b)}">${esc(b.title)}</a></h3><p class="short">${esc(b.short)}</p><div class="actions">${buy(b,'btn btn--sm')}<a class="link" href="${link(b)}">Details</a></div></article>`;

function categories(site, books) {
  const list = (site.categories || []).map(c => ({name:c.name, blurb:c.blurb || ''}));
  books.forEach(b => { if (!list.some(c => c.name === b._cat)) list.push({name:b._cat, blurb:''}); });
  return list.map(c => ({...c, slug:slug(c.name), books:books.filter(b => b._cat === c.name)})).filter(c => c.books.length);
}

function chrome(site) {
  const nav = [['index.html','Home','home'],['books.html','Books','books'],['about.html','About','about'],['contact.html','Contact','contact']];
  const cur = page === 'book' ? 'books' : page;
  $('#site-header').innerHTML = `<div class="wrap bar"><a class="wordmark" href="index.html" aria-label="${esc(site.name)} home">MAIIO<span>DIGITAL</span></a><button class="nav-toggle" aria-expanded="false" aria-controls="nav">Menu</button><nav id="nav" aria-label="Main">${nav.map(n => `<a href="${n[0]}"${n[2]===cur?' aria-current="page"':''}>${n[1]}</a>`).join('')}</nav></div>`;
  const t = $('.nav-toggle'), n = $('#nav');
  t.addEventListener('click', () => { const o = n.classList.toggle('open'); t.setAttribute('aria-expanded', o); });
  $('#site-footer').innerHTML = `<div class="wrap foot"><div><a class="wordmark" href="index.html">MAIIO<span>DIGITAL</span></a><p>${esc(site.tagline || '')}</p></div><nav aria-label="Footer">${nav.map(x => `<a href="${x[0]}">${x[1]}</a>`).join('')}</nav><div><p><a href="mailto:${esc(site.email)}">${esc(site.email)}</a></p><p id="visitors-line" hidden>Visitors: <span id="visitors"></span></p></div></div><div class="wrap legal"><span>&copy; ${new Date().getFullYear()} ${esc(site.name)}</span><span>Independent publishing</span></div>`;
}

async function counter(site) {
  const c = site.counter; if (!c || !c.enabled) return;
  const base = `https://api.counterapi.dev/v1/${encodeURIComponent(c.namespace)}/${encodeURIComponent(c.key)}`;
  const counted = sessionStorage.getItem('maiio-counted');
  try {
    const d = await (await fetch(counted ? base : base + '/up')).json();
    sessionStorage.setItem('maiio-counted', '1');
    if (typeof d.count !== 'number') return;
    const s = String(d.count).padStart(6, '0');
    $('#visitors').textContent = s.length === 6 ? s.slice(0,3) + ',' + s.slice(3) : d.count.toLocaleString('en-US');
    $('#visitors-line').hidden = false;
  } catch (e) { /* counter stays hidden if the service is unreachable */ }
}

function home(site, books) {
 const shown = books.slice(0, 48), per = 12;
  const rows = Math.max(3, Math.ceil(shown.length / per));
  let html = '';
  for (let r = 0; r < rows; r++) {
    html += '<div class="case-row">' + shown.slice(r*per, (r+1)*per).map((b, k) => { const i = r*per + k; return `<a class="book-spine" href="${link(b)}" title="${esc(b.title)}" aria-label="${esc(b.title)}" style="--w:${22 + (i*13%5)*3}px;--h:${130 + (i*37%5)*10}px;background-color:${b._c};color:${isDark(b._c)?'#F6F3EC':'#161616'};--d:${i*40}ms"><span>${esc(b.title)}</span></a>`; }).join('') + '</div><div class="case-board"></div>';
  }
  $('#shelf').innerHTML = html;

  const f = books.filter(b => b.featured);
  $('#featured-list').innerHTML = (f.length ? f : books).slice(0, 3).map(item).join('');
  $('#intro-text').innerHTML = (site.intro || []).map(p => `<p>${esc(p)}</p>`).join('');
  $('#category-rows').innerHTML = categories(site, books).map(c => `<a class="row" href="books.html#${c.slug}"><h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p><span>${c.books.length} ${c.books.length === 1 ? 'book' : 'books'}</span></a>`).join('');
}

function catalogue(site, books) {
  const cats = categories(site, books);
  const draw = () => {
    const h = decodeURIComponent(location.hash.slice(1));
    const active = cats.find(c => c.slug === h);
    $('#cat-nav').innerHTML = `<a href="books.html"${active?'':' aria-current="true"'}>All</a>` + cats.map(c => `<a href="books.html#${c.slug}"${c===active?' aria-current="true"':''}>${esc(c.name)}</a>`).join('');
    $('#catalogue').innerHTML = (active ? [active] : cats).map(c => `<section class="cat-section" aria-labelledby="c-${c.slug}"><h2 id="c-${c.slug}">${esc(c.name)}</h2>${c.blurb?`<p>${esc(c.blurb)}</p>`:''}<div class="grid">${c.books.map(item).join('')}</div></section>`).join('');
  };
  draw(); window.addEventListener('hashchange', draw);
}

function bookPage(site, books) {
  const s = new URLSearchParams(location.search).get('b');
  const b = books.find(x => x.slug === s);
  const root = $('#book');
  if (!b) { root.innerHTML = '<h1 class="page-title">Book not found</h1><p>This book is no longer listed. <a class="link" href="books.html">See all books</a></p>'; return; }
  const origin = location.origin + location.pathname.replace(/[^/]*$/, '');
  const absCover = b.cover ? new URL(b.cover, origin).href : '';
  const desc = b.short || '';
  document.title = `${b.title} | MAIIO DIGITAL`;
  $('#m-desc').content = desc; $('#og-desc').content = desc; $('#og-title').content = `${b.title} | MAIIO DIGITAL`;
  $('#m-canon').href = origin + link(b);
  if (absCover) $('#og-img').content = absCover;
  const ld = document.createElement('script'); ld.type = 'application/ld+json';
  ld.textContent = JSON.stringify({'@context':'https://schema.org','@type':'Book',name:b.title,description:desc,image:absCover||undefined,author:b.author?{'@type':'Person',name:b.author}:undefined,publisher:{'@type':'Organization',name:site.name},offers:{'@type':'Offer',url:b.amazonUrl}});
  document.head.appendChild(ld);
  const list = a => (a && a.length) ? `<ul>${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : '';
  const det = Object.entries(b.details || {}).map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('');
  const rel = books.filter(x => x !== b && x._cat === b._cat).concat(books.filter(x => x !== b && x._cat !== b._cat)).slice(0, 3);
  root.innerHTML = `<p class="crumbs"><a href="books.html">Books</a> / <a href="books.html#${slug(b._cat)}">${esc(b._cat)}</a></p>
  <div class="book"><div class="book-cover">${cover(b)}</div><div>
  <p class="meta">${esc(b._cat)}${tag(b)}</p><h1>${esc(b.title)}</h1>${b.subtitle?`<p class="subtitle">${esc(b.subtitle)}</p>`:''}
  <p>${buy(b,'btn btn--lg')}</p>
  ${(b.description||[]).map(p => `<p>${esc(p)}</p>`).join('')}
  ${b.learn&&b.learn.length?`<h2>What readers will learn</h2>${list(b.learn)}`:''}
  ${b.audience&&b.audience.length?`<h2>Who it is for</h2>${list(b.audience)}`:''}
  ${det?`<h2>Book details</h2><dl class="details">${det}</dl>`:''}
  <p style="margin-top:2.5rem">${buy(b,'btn')}</p></div></div>
  ${rel.length?`<section class="related"><h2>More from MAIIO DIGITAL</h2><div class="grid">${rel.map(item).join('')}</div></section>`:''}`;
}

function about(site) {
  $('#about-intro').innerHTML = (site.intro || []).map(p => `<p>${esc(p)}</p>`).join('');
  $('#about-sections').innerHTML = (site.about || []).map(s => `<h2>${esc(s.heading)}</h2>${(s.text||[]).map(p => `<p>${esc(p)}</p>`).join('')}`).join('');
}

function contact(site) {
  const m = $('#contact-mail'); m.href = 'mailto:' + site.email; m.textContent = site.email;
  const f = $('#contact-form'), st = $('#form-status');
  f.addEventListener('submit', async e => {
    e.preventDefault();
    if (!f.checkValidity()) { st.textContent = 'Please fill in your name, a valid email and a message.'; return; }
    const d = Object.fromEntries(new FormData(f));
    if (d._gotcha) return;
    const ep = site.formEndpoint;
    if (!ep) {
      location.href = `mailto:${site.email}?subject=${encodeURIComponent('Message from ' + d.name)}&body=${encodeURIComponent(d.message + '\n\n' + d.name + ' (' + d.email + ')')}`;
      st.textContent = 'Your email app should open with the message ready to send.'; return;
    }
    st.textContent = 'Sending…';
    try {
      const r = await fetch(ep, {method:'POST', headers:{'Content-Type':'application/json', Accept:'application/json'}, body:JSON.stringify(d)});
      if (!r.ok) throw 0;
      f.reset(); st.textContent = 'Thank you. Your message has been sent.';
    } catch (x) { st.textContent = `Sorry, the message could not be sent. Please email ${site.email} directly.`; }
  });
}

(async () => {
  try {
    const [site, data] = await Promise.all([get('data/site.json'), get('data/books.json')]);
    const books = (data.books || data).map((b, i) => ({...b, slug:b.slug || slug(b.title), _c:/^#[0-9a-f]{6}$/i.test(b.color||'') ? b.color : PAL[i % PAL.length], _cat:b.category || 'Other Publications'}));
    chrome(site);
    if (page === 'home') home(site, books);
    if (page === 'books') catalogue(site, books);
    if (page === 'book') bookPage(site, books);
    if (page === 'about') about(site);
    if (page === 'contact') contact(site);
    counter(site);
  } catch (e) {
    console.error(e);
    $('#main').innerHTML = '<div class="wrap section"><p>The content could not be loaded. Please refresh the page.</p></div>';
  }
})();
})();

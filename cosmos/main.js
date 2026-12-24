/**
 * Cosmos — une el contenido, el mundo y la interfaz.
 * La dirección manda: #isla, #isla/grupo y #isla/grupo/recurso.
 */
import { World } from './world.js';
import { WORLD, dress, alone } from './islands.js';
import { $, el, icon, toast } from './dom.js';
import { paintThumb } from './sheets.js';
import { ISLANDS, loadLibrary, groupsOf, ideas, ideaItems, guestItems, newId, safeUrl, slug, fold } from './data.js';
import { connect } from './notion.js';
import { whoami, account, visit, download } from './cuenta.js';
import { openReport } from './denuncia.js';
import { setupAccount, openDoor, doorway, closeWorkshop, workshopOpen } from './taller.js';

const plural = (n, [one, many]) => `${n} ${n === 1 ? one : many}`;
/** En el servicio (scripts/build_servicio.py) cada persona tiene solo su isla: sin biblioteca, sin mapa y sin las otras siete. */
const SOLO = 'solo' in document.documentElement.dataset;
const PLACES = SOLO ? ISLANDS.filter((i) => i.id === 'ideas') : ISLANDS;
const META = Object.fromEntries(PLACES.map((i) => [i.id, i]));
const ALL = 'todo';
/** La vista previa publicada va sin las otras páginas del repo, los vídeos ni las descargas. */
const PREVIEW = 'preview' in document.documentElement.dataset;
/** Hasta aquí caben todas las láminas a la vez; por encima, se elige barco. */
const ALL_LIMIT = 45;

/** La isla ajena que se está visitando (?isla=…), o null. Mientras dura, el centro del mapa es suyo. */
let guest = null;
let who = null, world, lib = {}, groups = {}, byUid = new Map();
let at = { island: null, group: null, item: null }, shown = [];

/* ---------- contenido ---------- */

function refreshIdeas() {
  if (guest?.drawn) return; if (guest) guest.drawn = true;
  lib.ideas = guest ? guestItems(guest.recursos, (uid) => byUid.get(uid)) : ideaItems((uid) => byUid.get(uid));
  for (const k of [...byUid.keys()]) if (k.startsWith('ideas:')) byUid.delete(k);
  lib.ideas.forEach((i) => byUid.set(i.uid, i));
  groups.ideas = groupsOf(lib.ideas);
  world.setBoats('ideas', groups.ideas); world.setRoses(lib.ideas.length); drawLabels();
}

/* ---------- ruta ---------- */

const pathOf = (island, group, item) => `#${[island, group, item].filter(Boolean).map(encodeURIComponent).join('/')}`;
const pathOfItem = (it) => pathOf(it.island, groups[it.island].length > 1 ? slug(it.group) : ALL, it.id);
const go = (hash) => { if (location.hash === hash || (hash === '#' && !location.hash)) route(); else location.hash = hash; };

function route() {
  if (who) doorway();
  let parts = []; try { parts = location.hash.slice(1).split('/').map(decodeURIComponent); } catch { /* dirección rota: al mapa */ }
  let [island, group, id] = parts; if (!META[island]) island = SOLO ? 'ideas' : null;
  const gs = island ? groups[island] : [];
  let g = gs.find((x) => x.slug === group); const total = island ? lib[island].length : 0;
  let item = id && island ? byUid.get(`${island}:${id}`) : null;
  if (item && !g && total > ALL_LIMIT) g = gs.find((x) => x.name === item.group);
  const list = !island ? [] : g ? g.items : total <= ALL_LIMIT ? lib[island] : [];
  if (item && !list.includes(item)) item = null;
  const next = { island, group: g?.slug || null, item: item?.uid || null };
  const moved = next.island !== at.island || next.group !== at.group || list !== shown;
  at = next; shown = list;
  if (moved) { drawPlace(g); drawCrumbs(g); }
  if (workshopOpen() && (island !== 'ideas' || item)) closeWorkshop();
  drawDetail(item); // antes que la cámara: el panel cambia el encuadre
  if (moved) world.focus(island, list, { group: at.group });
  world.select(item ? list.indexOf(item) : -1);
  document.body.dataset.ink = island ? WORLD[island].ink : 'light';
  $('labels').inert = !!island; tip(null);
  $('hint').textContent = island ? '' : 'Arrastra para girar. Toca una isla para entrar.'; $('hint').classList.toggle('is-off', !!island);
  document.title = `${item ? `${item.title} · ` : ''}${island ? `${META[island].name} — ` : ''}Sangar Cosmos`;
}

const up = () => { if (at.item) go(pathOf(at.island, at.group || (groups[at.island].length > 1 ? null : ALL))); else if (at.group) go(pathOf(at.island)); else if (at.island && !SOLO) go('#'); };

/* ---------- mapa y pie ---------- */

const labels = {};
function drawLabels() {
  for (const m of PLACES) {
    const n = lib[m.id]?.length || 0;
    if (!labels[m.id]) { labels[m.id] = el('button', { type: 'button', class: 'label', onclick: () => go(pathOf(m.id)), onpointerenter: () => hot(m.id), onpointerleave: () => hot(null) }); $('labels').append(labels[m.id]); }
    labels[m.id].replaceChildren(el('b', {}, m.name), el('small', {}, n ? plural(n, m.unit) : 'Empieza aquí')); labels[m.id].half = 0;
  }
}
const hot = (id) => { for (const k in labels) labels[k].classList.toggle('is-hot', k === id); };

function drawCrumbs(g) {
  const c = $('crumbs'); if (!at.island) { c.replaceChildren(el('span', {}, 'Cosmos')); return; }
  const m = META[at.island];
  c.replaceChildren(...(SOLO ? [] : [el('button', { type: 'button', onclick: () => go('#') }, 'Cosmos'), el('i', {}, '/')]),
    ...(g ? [el('button', { type: 'button', onclick: () => go(pathOf(m.id)) }, m.name), el('i', {}, '/'), el('span', { 'aria-current': 'page' }, g.name)] : [el('span', {}, m.name)]));
}

function drawPlace(g) {
  const p = $('place'); p.hidden = !at.island; if (!at.island) return;
  const m = META[at.island], gs = groups[m.id], total = lib[m.id].length, empty = m.id === 'ideas' && !total;
  const scroll = p.dataset.island === m.id ? p.querySelector('.chips')?.scrollLeft : 0;
  if (p.dataset.island !== m.id) { p.style.animation = 'none'; void p.offsetWidth; p.style.animation = ''; }
  p.dataset.island = m.id;
  const links = [];
  if (total) links.push(el('button', { type: 'button', class: 'link', onclick: () => openSearch(true) }, 'Ver como lista'));
  if (m.home && !PREVIEW) links.push(el('a', { class: 'link', href: m.home[0] }, m.home[1]));
  if (m.id === 'ideas' && guest) links.push(el('button', { type: 'button', class: 'link', onclick: () => copy(location.origin + location.pathname + location.search) }, 'Copiar enlace'), SOLO && !who?.usuario && joinLink(), who && !guest.isla.mia && el('button', { type: 'button', class: 'link', onclick: () => report() }, 'Denunciar')); else if (m.id === 'ideas') { links.push(...cloudLinks()); if (total && !PREVIEW) links.push(el('button', { type: 'button', class: 'link', onclick: backup }, 'Descargar copia')); links.push(el('button', { type: 'button', class: 'link', onclick: () => $('backup-file').click() }, 'Cargar copia')); }
  const chip = (label, n, on, hash) => el('button', { type: 'button', class: 'chip', 'aria-pressed': String(on), onclick: () => go(hash) }, label, el('span', {}, String(n)));
  p.replaceChildren(...[
    el('div', { class: 'place__top' }, el('div', {}, el('h1', {}, g ? g.name : m.name), el('p', { class: 'place__line' }, empty ? guest ? 'Aún no hay nada a la vista en esta isla.' : SOLO ? `Aún está vacía. ${who?.usuario ? 'Guarda aquí enlaces, notas e imágenes: cada recurso abre una rosa.' : 'Pruébala: guarda un enlace, una nota o una imagen.'}` : 'Aún está vacía. Añade lo primero, o guarda aquí cualquier recurso de las otras islas.' : g ? plural(g.items.length, m.unit) : `${plural(total, m.unit)}. ${m.line}`)), el('div', { class: 'place__links' }, links)),
    gs.length > 1 && el('div', { class: 'chips', role: 'group', 'aria-label': 'Grupos' }, total <= ALL_LIMIT && chip('Todo', total, !g, pathOf(m.id)), gs.map((x) => chip(x.name, x.items.length, x === g, pathOf(m.id, x.slug))))
  ].filter(Boolean));
  const row = p.querySelector('.chips'); if (row) { row.scrollLeft = scroll || 0; const on = row.querySelector('[aria-pressed="true"]'); if (on) { const a = on.offsetLeft - row.offsetLeft; if (a < row.scrollLeft || a + on.offsetWidth > row.scrollLeft + row.clientWidth - 40) row.scrollLeft = a - 40; } row.addEventListener('wheel', (e) => { if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) row.scrollLeft += e.deltaY; }, { passive: true }); }
}

/* ---------- recurso ---------- */

const narrow = matchMedia('(max-width: 820px)');
function placePanel() {
  const d = workshopOpen() ? $('workshop') : $('detail'), on = !d.hidden; document.body.classList.toggle('has-detail', on);
  world.sheets.group.visible = !(workshopOpen() && narrow.matches); // en móvil solo cabe la isla que decoras
  world.setPanel(on && !narrow.matches ? d.offsetWidth / 2 : 0, on && narrow.matches ? d.offsetHeight * (workshopOpen() ? 0.56 : 0.12) : 0);
}

let lastFocus = null;
function drawDetail(it) {
  const d = $('detail'), was = d.hidden;
  if (!it) { if (!was) { d.hidden = true; d.replaceChildren(); placePanel(); if (lastFocus?.isConnected) lastFocus.focus(); } return; }
  if (was) lastFocus = document.activeElement;
  const i = shown.indexOf(it), step = (k) => go(pathOfShown(shown[(i + k + shown.length) % shown.length]));
  const src = it.ref || it, own = it.own;
  const cv = el('canvas', { width: 800, height: 500 }), media = el('div', { class: 'media' }, cv); paintThumb(cv.getContext('2d'), it, 0, 0, 800, 500);
  if (!PREVIEW && !it.image && src.poster) { const im = el('img', { alt: '', src: src.poster, onerror: () => im.remove() }); media.append(im); }
  if (!PREVIEW && !it.image && src.video) { const v = el('video', { src: src.video, muted: true, loop: true, playsInline: true, autoplay: !matchMedia('(prefers-reduced-motion: reduce)').matches, controls: matchMedia('(prefers-reduced-motion: reduce)').matches, onloadeddata: () => v.classList.add('is-on'), onerror: () => v.remove() }); media.append(v); }

  const actions = [];
  const main = src.fields.find((f) => f.copy && f.copy !== 'Copiar');
  if (main) actions.push(el('button', { type: 'button', class: 'solid', onclick: () => copy(main.value) }, main.copy));
  if (src.demo && !PREVIEW) actions.push(el('a', { class: 'ghost', href: src.demo, target: '_blank', rel: 'noopener' }, 'Abrir demo'));
  if (it.url) actions.push(el('a', { class: main ? 'ghost' : 'solid', href: it.url, target: '_blank', rel: 'noopener' }, own || it.guest ? 'Abrir enlace' : 'Abrir web'));
  if (src.link && !PREVIEW) actions.push(el('a', { class: 'ghost', href: src.link[0] }, src.link[1]));
  if (own) {
    if (own.removed || own.hidden) it = { ...it, tags: [own.removed ? 'La administración lo ha retirado de tu isla pública. Tú lo sigues viendo.' : 'Solo para mí'] };
    const del = el('button', { type: 'button', class: 'ghost', onclick: () => { if (del.dataset.sure) removeIdea(it); else { del.dataset.sure = '1'; del.textContent = '¿Seguro? Borrar'; setTimeout(() => { delete del.dataset.sure; del.textContent = 'Borrar'; }, 3500); } } }, 'Borrar');
    actions.push(el('button', { type: 'button', class: 'ghost', onclick: () => openIdea(own) }, 'Editar'), del);
    if (own.nid && cloud?.linkOf) actions.push(el('a', { class: 'ghost', href: cloud.linkOf(own.nid), target: '_blank', rel: 'noopener' }, 'Abrir en Notion'));
    if (it.ref) actions.push(el('button', { type: 'button', class: 'ghost', onclick: () => go(pathOfItem(it.ref)) }, `Ver en ${META[it.ref.island].name}`));
  } else if (it.guest) actions.push(el('button', { type: 'button', class: main || it.url ? 'ghost' : 'solid', onclick: () => borrow(it) }, say.keep), who && !guest.isla.mia && el('button', { type: 'button', class: 'ghost', onclick: () => report(it) }, 'Denunciar'));
  else actions.push(el('button', { type: 'button', class: 'ghost', onclick: () => openIdea({ title: it.title, ref: it.uid }) }, say.keep));

  const field = (f) => el('section', { class: 'field' }, el('div', { class: 'field__head' }, el('h3', {}, f.label), f.copy && el('button', { type: 'button', class: 'link', onclick: () => copy(f.value) }, 'Copiar')), f.copy ? el('pre', { tabIndex: 0 }, f.value) : el('p', {}, f.value));
  const doc = src.doc && el('div', { class: 'doc' }, el('p', {}, 'Cargando la guía…'));
  d.replaceChildren(...[
    el('div', { class: 'detail__nav' },
      el('button', { type: 'button', class: 'icon', 'aria-label': 'Anterior', onclick: () => step(-1), disabled: shown.length < 2 }, icon('m15 5-7 7 7 7')), el('button', { type: 'button', class: 'icon', 'aria-label': 'Siguiente', onclick: () => step(1), disabled: shown.length < 2 }, icon('m9 5 7 7-7 7')),
      el('span', {}, `${i + 1} de ${shown.length}`), el('button', { type: 'button', class: 'icon', 'aria-label': 'Cerrar', onclick: up }, icon('M6 6l12 12M18 6 6 18'))),
    media, el('h2', {}, it.title), it.sub && el('p', { class: 'detail__sub' }, it.sub), it.desc && el('p', { class: 'detail__desc' }, it.desc),
    it.tags?.length && el('p', { class: 'detail__tags' }, it.tags.join(', ')), el('div', { class: 'detail__actions' }, actions), src.fields.map(field), doc
  ].flat().filter(Boolean));
  d.hidden = false; d.scrollTop = 0; placePanel(); if (was) d.focus({ preventScroll: true });
  if (doc) fetch(src.doc).then((r) => { if (!r.ok) throw 0; return r.text(); }).then((t) => doc.replaceChildren(...markdown(t))).catch(() => doc.replaceChildren(el('p', {}, `No se ha podido leer ${src.doc}.`)));
}
const pathOfShown = (it) => pathOf(it.island, at.group || ALL, it.id);

/** Markdown justo para las guías: títulos, listas, código y párrafos. */
function markdown(src) {
  const out = []; let list = null, pre = null, para = [];
  const inline = (s) => s.split(/(`[^`]+`|\*\*[^*]+\*\*)/).map((p) => (p.startsWith('`') && p.length > 2 ? el('code', {}, p.slice(1, -1)) : p.startsWith('**') && p.length > 4 ? el('b', {}, p.slice(2, -2)) : p.replace(/\[([^\]]+)\]\([^)]*\)/g, '$1').replace(/(^|\s)\*([^*]+)\*/g, '$1$2')));
  const flush = () => { if (para.length) out.push(el('p', {}, inline(para.join(' ')))); para = []; };
  for (const line of src.split('\n')) {
    if (line.startsWith('```')) { flush(); list = null; if (pre) { out.push(el('pre', { tabIndex: 0 }, pre.join('\n'))); pre = null; } else pre = []; continue; }
    if (pre) { pre.push(line); continue; }
    const h = line.match(/^(#{1,6})\s+(.*)/), li = line.match(/^\s*(?:[-*]|\d+\.)\s+(.*)/);
    if (h) { flush(); list = null; if (h[1].length > 1) out.push(el(h[1].length === 2 ? 'h3' : 'h4', {}, inline(h[2]))); } else if (li) { flush(); if (!list) { list = el('ul'); out.push(list); } list.append(el('li', {}, inline(li[1]))); } else if (/^\s*---+\s*$/.test(line)) { flush(); list = null; } else if (!line.trim()) { flush(); list = null; } else if (/^\s*\|[\s:|-]+\|\s*$/.test(line)) { /* separador de tabla */ } else if (line.trim().startsWith('|')) { flush(); out.push(el('p', {}, inline(line.split('|').map((c) => c.trim()).filter(Boolean).join(' · ')))); } else { list = null; para.push(line.replace(/^>\s?/, '').trim()); }
  }
  flush(); return out;
}

/* ---------- avisos ---------- */

async function copy(v) {
  try { await navigator.clipboard.writeText(v); toast('Copiado'); } catch {
    const t = el('textarea', { value: v }); t.style.cssText = 'position:fixed;opacity:0'; document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); toast(ok ? 'Copiado' : 'El navegador no deja copiar. Selecciona el texto a mano.');
  }
}
function tip(title, sub, px) { const t = $('tip'); t.hidden = !title; if (!title) return; t.replaceChildren(title, sub ? el('small', {}, sub) : ''); moveTip(px); }
function moveTip([x, y] = [0, 0]) { const t = $('tip'); if (t.hidden) return; t.style.transform = `translate(${Math.min(x + 16, innerWidth - t.offsetWidth - 12)}px, ${Math.min(y + 18, innerHeight - t.offsetHeight - 12)}px)`; }

/* ---------- buscar y listar ---------- */

let found = [], cursor = 0, scoped = null;
const EVERYWHERE = SOLO ? 'Buscar en toda la isla' : 'Buscar en todo el Cosmos';
function openSearch(scope) {
  scoped = scope && at.island ? { island: at.island, group: at.group } : null;
  $('search').showModal(); const i = $('search-input'); i.value = ''; i.focus(); search();
}
function search() {
  const q = fold($('search-input').value).split(/\s+/).filter(Boolean), chip = $('search-scope');
  const gName = scoped?.group && groups[scoped.island].find((g) => g.slug === scoped.group)?.name;
  chip.hidden = !scoped; if (scoped) chip.replaceChildren(gName || META[scoped.island].name, icon('M7 7l10 10M17 7 7 17')); chip.setAttribute('aria-label', EVERYWHERE);
  $('search-input').placeholder = scoped ? 'Filtrar la lista' : EVERYWHERE;
  let pool = scoped ? lib[scoped.island] : [...byUid.values()]; if (gName) pool = pool.filter((x) => x.group === gName);
  if (q.length) pool = pool.map((it) => { it.hay ||= [fold(it.title), fold([it.group, it.sub, META[it.island].name, ...(it.tags || [])].join(' ')), fold(it.desc)]; let s = 0; for (const w of q) { const k = it.hay[0].startsWith(w) ? 6 : it.hay[0].includes(w) ? 4 : it.hay[1].includes(w) ? 2 : it.hay[2].includes(w) ? 1 : 0; if (!k) return null; s += k; } return [s, it]; }).filter(Boolean).sort((a, b) => b[0] - a[0]).map((x) => x[1]);
  found = q.length || scoped ? pool : []; cursor = 0;
  const list = $('search-list'); list.scrollTop = 0;
  if (!found.length) { list.replaceChildren(el('li', {}, el('p', {}, q.length ? `Nada con esas palabras. Prueba con menos${SOLO ? '' : ', o busca en todo el Cosmos'}.` : `${plural(byUid.size, ['recurso', 'recursos'])}. Busca por nombre, categoría o descripción.`))); return; }
  list.replaceChildren(...found.slice(0, 160).map((it, i) => { const cv = el('canvas', { width: 128, height: 80 }); return el('li', {}, el('button', { type: 'button', 'aria-current': String(i === 0), onclick: () => pick(it) }, cv, el('span', {}, el('b', {}, it.title), el('small', {}, `${scoped || SOLO ? '' : `${META[it.island].name}, `}${it.group}`)))); }));
  // las miniaturas se pintan cuando asoman
  thumbs?.disconnect(); thumbs = new IntersectionObserver((es) => es.forEach((e) => { if (!e.isIntersecting) return; thumbs.unobserve(e.target); const it = found[[...list.children].indexOf(e.target.closest('li'))]; if (it) paintThumb(e.target.getContext('2d'), it, 0, 0, 128, 80); }), { root: list, rootMargin: '120px' });
  list.querySelectorAll('canvas').forEach((c) => thumbs.observe(c));
}
let thumbs;
function pick(it) { $('search').close(); go(pathOfItem(it)); }

/* ---------- ideas ---------- */

let editing = null, image = '';
function openIdea(from = {}) {
  const f = $('idea-form').elements; editing = from; setImage(from.image || '');
  f.hidden.checked = !!from.hidden; $('idea-hidden').hidden = !who?.usuario;
  $('idea-heading').textContent = from.id ? say.edit : from.ref || from.borrowed ? say.keep : say.add;
  f.title.value = from.title || ''; f.note.value = from.note || ''; f.url.value = from.url || ''; f.group.value = from.group || (at.island === 'ideas' && !guest && at.group && groups.ideas.find((g) => g.slug === at.group)?.name) || '';
  const ref = from.ref && byUid.get(from.ref); $('idea-ref').hidden = !ref; if (ref) $('idea-ref').textContent = `Enlazada con «${ref.title}», de ${META[ref.island].name}.`;
  $('idea-groups').replaceChildren(...[...new Set(ideas.list.map((x) => x.group))].map((g) => el('option', { value: g }))); $('idea-error').hidden = true;
  $('idea').showModal(); f.title.focus(); f.title.select();
}
/** Copia a lo tuyo un recurso de la isla que visitas. */
const report = (item) => openReport({ isla: guest.address, nombre: guest.isla.nombre, item, email: who?.usuario?.email });
async function borrow(it) {
  if (guest.isla.mia) { toast('Ya es tuyo: esta es tu isla.'); return; }
  let img = ''; if (it.guest.image) { try { img = await download(it.guest.image); } catch { toast('Su imagen no se ha podido copiar.'); } }
  const ref = it.ref ? it.guest.ref : '';
  openIdea({ borrowed: true, title: it.title, note: [it.desc, `De la isla «${guest.isla.nombre}».`].filter(Boolean).join('\n\n'), url: it.url, image: img, group: it.group, ref });
}
function setImage(src) { image = src; $('idea-preview').hidden = $('idea-image-clear').hidden = !src; $('idea-image-note').hidden = !!src; if (src) $('idea-preview').src = src; else $('idea-preview').removeAttribute('src'); }
async function readImage(file) {
  if (!file?.type.startsWith('image/')) return;
  try {
    const b = await createImageBitmap(file), k = Math.min(1, 720 / b.width, 720 / b.height), c = el('canvas', { width: Math.round(b.width * k), height: Math.round(b.height * k) });
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); setImage(c.toDataURL('image/jpeg', 0.78));
  } catch { ideaError('No se ha podido leer esa imagen. Prueba con JPG, PNG o WebP.'); }
}
const ideaError = (t) => { $('idea-error').textContent = t; $('idea-error').hidden = false; };
function saveIdea(e) {
  e.preventDefault(); const f = $('idea-form').elements, title = f.title.value.trim(), raw = f.url.value.trim(), url = safeUrl(raw);
  if (!title) { ideaError('Ponle un título para poder encontrarla.'); f.title.focus(); return; }
  if (raw && !url) { ideaError('Ese enlace no parece una dirección web.'); f.url.focus(); return; }
  const idea = { id: editing.id || newId(), title, note: f.note.value.trim(), group: f.group.value.trim() || 'Sin ordenar', url, image, ref: editing.ref || '', hidden: f.hidden.checked, at: editing.at || Date.now() };
  // Si la idea ha cambiado en Notion con el formulario abierto, solo mandan los campos que has tocado.
  const now = editing.id && ideas.list.find((x) => x.id === editing.id);
  if (now) for (const k of ['title', 'note', 'group', 'url', 'image', 'ref']) if (idea[k] === (editing[k] || '')) idea[k] = now[k];
  if (now && idea.hidden === !!editing.hidden) idea.hidden = now.hidden;
  if (!ideas.upsert(idea)) { ideaError('El navegador no tiene sitio para guardarla. Quita la imagen o descarga una copia y borra ideas antiguas.'); return; }
  $('idea').close(); const linked = idea.ref && !editing.id; refreshIdeas(); toast(say.saved); push(idea.id);
  if (guest || (linked && at.island !== 'ideas')) return; // sigues donde estabas
  go(pathOfItem(byUid.get(`ideas:${idea.id}`)));
}
function removeIdea(it) {
  const nid = ideas.list.find((x) => x.id === it.id)?.nid;
  if (!ideas.remove(it.id)) { toast('El navegador no ha dejado borrarla.'); return; } refreshIdeas(); toast(nid && cloud ? cloud.words.gone : say.gone); if (nid) trash(nid);
  go(pathOf('ideas', groups.ideas.some((g) => g.slug === at.group) ? at.group : null));
}
function backup() {
  const a = el('a', { href: URL.createObjectURL(new Blob([JSON.stringify({ app: 'sangar-cosmos', ideas: ideas.list.map(({ nid, img, dirty, tried, file, removed, ...x }) => x) }, null, 2)], { type: 'application/json' })), download: `ideas-cosmos-${new Date().toISOString().slice(0, 10)}.json` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function restore(file) {
  if (!file) return; let n = -2; try { n = ideas.merge(JSON.parse(await file.text())); } catch { /* no es JSON */ }
  if (n > 0) { refreshIdeas(); route(); toast(`${plural(n, META.ideas.unit)} de la copia`); sync(); } else toast(n === -1 ? 'No caben en este navegador.' : 'Ese archivo no es una copia de ideas.');
}

/* ---------- Notion o cuenta ---------- */

/**
 * Las ideas se ven al momento y suben después, de una en una (`line`), para que un alta,
 * un cambio y un borrado seguidos lleguen en orden.
 */
let cloud = null, line = Promise.resolve(), busy = 0, trouble = null, lastPull = 0;
const queue = (job) => { busy++; redrawCloud(); line = line.then(job).then(() => { trouble = null; }, (e) => { console.warn('Sincronizar', e); trouble = e; if (cloud && (guest || (narrow.matches && document.body.classList.contains('has-detail')))) toast(cloud.explain(e)); }).finally(() => { busy--; redrawCloud(); }); return line; };

const joinLink = () => el('button', { type: 'button', class: 'link', onclick: () => openDoor(who?.registro === 'cerrado' ? 'entrar' : 'registro') }, who?.registro === 'cerrado' ? 'Entrar' : 'Crear mi isla');
function cloudLinks() {
  if (!cloud && who && SOLO) return [joinLink()];
  if (!cloud) return who && ideas.list.length ? [el('span', { class: 'cloud' }, 'Solo en este navegador.'), el('button', { type: 'button', class: 'link', onclick: () => openDoor('entrar') }, 'Entrar para no perderlas')] : [];
  const n = ideas.pending().length, loose = who ? ideas.strays().length : 0, wait = n ? ` ${n === 1 ? 'Queda 1' : `Quedan ${n}`} por subir.` : '';
  if (busy) return [el('span', { class: 'cloud' }, cloud.words.busy)];
  if (trouble?.code === 'sesion') return [el('span', { class: 'cloud cloud--bad' }, trouble.message + wait), el('button', { type: 'button', class: 'link', onclick: () => openDoor('entrar', { email: who.usuario?.email }) }, 'Entrar')];
  if (trouble) return [el('span', { class: 'cloud cloud--bad' }, cloud.explain(trouble) + wait), el('button', { type: 'button', class: 'link', onclick: sync }, 'Reintentar')];
  if (n) return [el('span', { class: 'cloud' }, wait.trim()), el('button', { type: 'button', class: 'link', onclick: sync }, cloud.words.up)];
  if (loose) return [el('span', { class: 'cloud' }, `${SOLO ? (loose === 1 ? 'Hay 1 recurso suelto' : `Hay ${loose} recursos sueltos`) : loose === 1 ? 'Hay 1 idea suelta' : `Hay ${loose} ideas sueltas`} en este navegador, de antes de tener cuenta.`), el('button', { type: 'button', class: 'link', onclick: () => { ideas.adopt(); repaint(); sync(); } }, 'Traer a mi isla')];
  return [el('span', { class: 'cloud' }, cloud.words.ok), el('button', { type: 'button', class: 'link', onclick: sync }, 'Actualizar')];
}
function redrawCloud() { if (cloud && at.island === 'ideas') drawPlace(groups.ideas.find((g) => g.slug === at.group)); }
/** Repinta la isla sin cerrar lo que estás leyendo. */
function repaint() { if (guest) return; refreshIdeas(); if (at.island === 'ideas') { const y = $('detail').scrollTop; route(); $('detail').scrollTop = y; } }

async function pull() { const rows = await cloud.pull(); lastPull = Date.now(); if (ideas.absorb(rows)) repaint(); }
async function send(id) {
  let x = ideas.list.find((y) => y.id === id); if (!x) return;
  if (!x.nid && x.tried) { await pull(); x = ideas.list.find((y) => y.id === id); if (!x) return; } // quizá llegó la otra vez
  const fields = ['title', 'note', 'group', 'url', 'ref', 'hidden', 'image'], sent = { ...x };
  if (x.nid && !x.dirty.length) return;
  let lost, nid = x.nid;
  if (nid) ({ lost } = await cloud.update(x, x.dirty)); else { ideas.patch(id, { tried: true }); ({ nid, lost } = await cloud.create(x)); }
  const now = ideas.list.find((y) => y.id === id);
  if (!now) { if (!sent.nid) await cloud.remove(nid); return; } // la borraste mientras subía
  const dirty = fields.filter((f) => now[f] !== sent[f] || (f === 'image' && lost)), up = sent.nid ? sent.dirty.includes('image') : !!sent.image;
  ideas.patch(id, { nid, tried: false, dirty, img: up && !lost ? (sent.image ? '*' : '') : now.img });
  if (lost) toast(cloud.words.photo);
  if (!sent.nid) repaint();
}
function push(id) { if (cloud) queue(() => send(id)); }
function trash(nid) { if (cloud) queue(() => cloud.remove(nid).catch(async (e) => { ideas.gone.delete(nid); toast(cloud.words.keep); await pull().catch(() => {}); throw e; })); }
/** Baja lo de Notion y sube lo pendiente. Las subidas solo salen de un botón tuyo. */
function sync() { if (cloud) queue(async () => { await pull(); for (const x of ideas.pending()) await send(x.id); }).then(photos); }

const unreadable = new Set(); let fetching = false;
async function photos() {
  if (fetching) return; fetching = true; let fresh = 0, t = Date.now();
  try {
    for (;;) {
      const x = ideas.list.find((y) => y.nid && y.file && !y.image && !y.dirty.includes('image') && !unreadable.has(y.file.key)); if (!x) break;
      const { key, file } = x.file;
      try { const src = await cloud.image(file), now = ideas.list.find((y) => y.id === x.id); if (now && !now.image && now.file?.key === key && !now.dirty.includes('image')) { ideas.patch(x.id, { image: src, img: key }); fresh++; } else unreadable.add(key); } catch (e) { console.warn('Imagen', e); unreadable.add(key); }
      if (fresh && Date.now() - t > 1500 && !document.querySelector('dialog[open]')) { repaint(); fresh = 0; t = Date.now(); }
    }
  } finally { fetching = false; }
  if (fresh) repaint();
}
const look = () => queue(pull).then(photos);
/** Conecta las ideas a donde se guardan de verdad: tu cuenta o, en la página de Claude, Notion. */
async function startCloud() {
  cloud = who?.usuario ? account : who ? null : await connect(); if (cloud) { ideas.cloud = true; look(); }
  document.addEventListener('visibilitychange', () => { if (cloud && !document.hidden && !busy && !trouble && Date.now() - lastPull > 60000) look(); });
}

/* ---------- cuenta ---------- */

const OWN_LINE = META.ideas.line, OWN_UNIT = META.ideas.unit;
let say;
function speak(user) {
  say = user || SOLO ? { add: 'Nuevo recurso', edit: 'Editar recurso', keep: 'Guardar en mi isla', save: 'Guardar recurso', saved: 'Recurso guardado', gone: 'Recurso borrado' } : { add: 'Nueva idea', edit: 'Editar idea', keep: 'Guardar en mis ideas', save: 'Guardar idea', saved: 'Idea guardada', gone: 'Idea borrada' };
  Object.assign(META.ideas, user ? { name: user.isla.nombre, line: 'Tu isla. Cada recurso que guardas abre una rosa.', unit: ['recurso', 'recursos'] } : SOLO ? { name: 'Tu isla', line: 'Solo existe en este navegador: crea tu cuenta para no perderla.', unit: ['recurso', 'recursos'] } : { name: 'Mis ideas', line: OWN_LINE, unit: OWN_UNIT });
  if (guest) Object.assign(META.ideas, { name: guest.isla.nombre, line: guest.isla.mia ? 'Así ven tu isla los demás.' : 'Estás de visita. Lo que te guste, guárdalo en la tuya.', unit: ['recurso', 'recursos'] });
  $('open-idea').hidden = !!guest; $('open-idea').querySelector('span').textContent = say.add; $('open-idea').setAttribute('aria-label', say.add); $('idea-save').textContent = say.save;
  const isla = guest?.isla || user?.isla; dress(isla?.forma, isla?.cielo);
}
function settle(user) { who.usuario = user; speak(user); if (!guest) world.rebuild('ideas'); trouble = null; repaint(); if (at.island && (guest || at.island !== 'ideas')) { drawPlace(groups[at.island]?.find((g) => g.slug === at.group)); drawCrumbs(groups[at.island]?.find((g) => g.slug === at.group)); if (at.item) drawDetail(byUid.get(at.item)); } }
const household = {
  async enter(user) { await line; cloud = account; ideas.cloud = true; ideas.load(user.llave); settle(user); look(); if (guest) toast('Ya estás dentro'); else if (!at.island) go('#ideas'); },
  leave() { ideas.forget(); cloud = null; ideas.cloud = false; ideas.load(); settle(null); },
  /** Sube lo que quede y dice cuánto no ha podido subir. */
  async flush() { await line; if (ideas.pending().length) { sync(); await line; } return ideas.pending().length; },
  dress(isla) { who.usuario = { ...who.usuario, isla: { ...who.usuario.isla, ...isla, nombre: isla.nombre || who.usuario.isla.nombre } }; speak(who.usuario); world.rebuild('ideas'); repaint(); },
  visit() { if (at.island !== 'ideas' || at.item) go('#ideas'); },
  panel: placePanel,
  count: () => ({ seen: ideas.list.filter((x) => !x.hidden && !x.removed).length, hidden: ideas.list.filter((x) => x.hidden).length }),
  shared(isla) { who.usuario = { ...who.usuario, isla: { ...who.usuario.isla, ...isla } }; },
  touring: () => !!guest, copy
};

/* ---------- arranque ---------- */

const handlers = {
  pick(h) {
    if (!h) { if (at.item) up(); return; }
    if (h.type === 'island') go(pathOf(h.island)); else if (h.type === 'boat') go(pathOf(h.island, h.group.slug)); else if (h.type === 'sheet') go(pathOfShown(shown[h.index]));
  },
  hover(h, px) {
    hot(h?.type === 'island' ? h.island : null);
    if (h?.type === 'boat') tip(h.group.name, plural(h.group.items.length, META[h.island].unit), px); else if (h?.type === 'sheet') tip(shown[h.index].title, shown[h.index].sub || shown[h.index].group, px); else tip(null);
  },
  hoverMove: moveTip,
  drag() { if (!at.island) $('hint').classList.add('is-off'); tip(null); },
  reflow() { if (at.island) world.focus(at.island, shown, { group: at.group }); else world.frame(); placePanel(); if (at.item) world.select(shown.findIndex((x) => x.uid === at.item)); },
  frame() { if (at.island) return; for (const id in labels) { let [x, y] = world.screenOf(id); const half = (labels[id].half ||= labels[id].offsetWidth / 2) + 8; x = Math.max(half, Math.min(innerWidth - half, x)); labels[id].style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, 0)`; } }
};

function listen() {
  addEventListener('hashchange', route); narrow.addEventListener('change', placePanel);
  $('open-search').onclick = () => openSearch(false); $('open-idea').onclick = () => openIdea();
  $('search-input').oninput = search; $('search-scope').onclick = () => { scoped = null; search(); $('search-input').focus(); };
  $('search-input').onkeydown = (e) => {
    const bs = [...$('search-list').querySelectorAll('button')]; if (!bs.length) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); bs[cursor]?.setAttribute('aria-current', 'false'); cursor = (cursor + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length; bs[cursor].setAttribute('aria-current', 'true'); bs[cursor].scrollIntoView({ block: 'nearest' }); }
    if (e.key === 'Enter') { e.preventDefault(); pick(found[cursor]); }
  };
  $('idea-form').addEventListener('submit', saveIdea); $('idea-file').onchange = (e) => { readImage(e.target.files[0]); e.target.value = ''; }; $('idea-image-clear').onclick = () => setImage('');
  $('idea').addEventListener('paste', (e) => { const f = [...(e.clipboardData?.files || [])].find((x) => x.type.startsWith('image/')); if (f) { e.preventDefault(); readImage(f); } });
  $('backup-file').onchange = (e) => { restore(e.target.files[0]); e.target.value = ''; };
  document.querySelectorAll('dialog').forEach((d) => { d.addEventListener('pointerdown', (e) => { if (e.target === d && d.id === 'search') d.close(); }); const x = d.querySelector('[data-close]'); if (x) x.onclick = () => d.close(); });
  addEventListener('keydown', (e) => {
    if (document.querySelector('dialog[open]') || e.target.matches?.('input, textarea')) return;
    if (e.key === 'Escape') up();
    else if (e.key === '/' || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) { e.preventDefault(); openSearch(false); }
    else if (at.item && (e.key === 'ArrowRight' || e.key === 'ArrowLeft') && !e.target.matches?.('pre')) { const i = shown.findIndex((x) => x.uid === at.item); go(pathOfShown(shown[(i + (e.key === 'ArrowRight' ? 1 : -1) + shown.length) % shown.length])); }
  });
}

async function start() {
  const tell = (t) => { $('veil-text').textContent = t; };
  const probe = document.createElement('canvas').getContext('webgl2');
  if (!probe) { $('veil-text').replaceChildren('Este navegador no puede mostrar el mundo 3D. ', SOLO ? 'Prueba con otro, o en otro equipo.' : el('a', { href: 'index.html' }, 'Abrir la biblioteca normal')); return; }
  probe.getExtension('WEBGL_lose_context')?.loseContext();
  const address = new URLSearchParams(location.search).get('isla');
  let missing; const asked = whoami(), hosted = address ? visit(address) : null;
  if (SOLO) { alone(); lib = { ideas: [] }; missing = []; } else try { ({ lib, missing } = await loadLibrary()); } catch { tell('No se han podido leer los datos. Arranca el servidor con python3 server.py y recarga.'); return; }
  await Promise.allSettled(['600 40px Raleway', '400 40px "Stinger Fit Light"'].map((f) => document.fonts.load(f)));
  await new Promise((r) => setTimeout(r, 30)); // deja pintar el velo antes de construir
  who = await asked; guest = await hosted; if (guest) guest.address = address; const lost = address && !guest;
  if (lost) history.replaceState(null, '', location.pathname + location.hash); else if (guest && !location.hash) history.replaceState(null, '', '#ideas');
  speak(who?.usuario); if (who) setupAccount(who, household);
  world = new World($('world'), handlers);
  for (const m of PLACES) { if (m.id === 'ideas') continue; lib[m.id].forEach((i) => byUid.set(i.uid, i)); groups[m.id] = groupsOf(lib[m.id]); if (m.id !== 'vault') groups[m.id].sort((a, b) => b.items.length - a.items.length); groups[m.id].forEach((g, i) => g.items.forEach((x) => { x.ink = i + ISLANDS.indexOf(m); })); world.setBoats(m.id, groups[m.id]); }
  ideas.load(who?.usuario?.llave); refreshIdeas(); listen(); shown = null; route(); if (!at.island || SOLO) world.intro();
  world.start(); $('veil').classList.add('is-off');
  if (missing.length) toast(`Faltan datos: ${missing.join(', ')}`);
  if (lost) toast('Esa isla no existe o ya no es pública.'); else if (SOLO && !who) toast('Las cuentas no responden ahora mismo. Prueba más tarde.');
  startCloud();
}
start().catch((e) => { console.error(e); $('veil-text').textContent = 'El Cosmos no ha podido arrancar. El detalle está en la consola del navegador.'; });

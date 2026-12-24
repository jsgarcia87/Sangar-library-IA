/**
 * Cosmos — contenido.
 * Lee los JSON de data/ y los convierte en islas > grupos > recursos.
 * También guarda las ideas propias en localStorage y las casa con las de Notion (notion.js).
 */
export const IDEAS_KEY = 'sangar_cosmos_ideas';

const PROMPT_LABELS = {
  animation_styles: 'Estilos de animación', claude_code: 'Claude Code y SaaS', ux_ui: 'UX/UI y producto', video_ia: 'Vídeo IA y social',
  logo_reveal: 'Logo reveal', kinetic_typography: 'Tipografía cinética', abstract_loop: 'Bucles y VJ', ui_animation: 'UI y spatial', product_showcase: 'Productos 3D'
};
const UI_LABELS = { cards: 'Tarjetas', buttons: 'Botones', navigation: 'Navegación', backgrounds: 'Fondos', text: 'Texto', animation: 'Animación' };
const GUIDES = [
  ['after-effects-expressions', 'Expresiones de After Effects'], ['motion-graphics-guide', 'Guía de motion graphics'],
  ['prompt-engineering-video', 'Prompt engineering para vídeo'], ['tools-comparison', 'Comparativa de herramientas']
];

/** Las islas, en el orden en que rodean el observatorio. */
export const ISLANDS = [
  { id: 'ideas', name: 'Mis ideas', line: 'Lo tuyo. Cada idea que guardas abre una rosa en las columnas.', unit: ['idea', 'ideas'] },
  { id: 'vault', name: 'Motion Vault', line: 'Cada barco carga una categoría. Elige uno para abrir sus láminas.', unit: ['animación', 'animaciones'], home: ['components.html#vault', 'Abrir en la galería'] },
  { id: 'prompts', name: 'Prompts', line: 'Curados y listos para copiar.', unit: ['prompt', 'prompts'], home: ['index.html#library', 'Abrir en la biblioteca'] },
  { id: 'glosario', name: 'Guías y glosario', line: 'Principios, cámara, luz y las guías largas.', unit: ['entrada', 'entradas'], home: ['index.html#glossary', 'Abrir el glosario'] },
  { id: 'storyboards', name: 'Storyboards y presets', line: 'Plano a plano, y los presets de vídeo y hero frames.', unit: ['plantilla', 'plantillas'], home: ['index.html#storyboard', 'Abrir storyboards'] },
  { id: 'expresiones', name: 'Expresiones AE', line: 'Código que mueve capas en After Effects.', unit: ['expresión', 'expresiones'], home: ['index.html#expressions', 'Abrir expresiones'] },
  { id: 'herramientas', name: 'Herramientas IA', line: 'Qué motor usar para cada cosa.', unit: ['herramienta', 'herramientas'], home: ['index.html#tools', 'Abrir el directorio'] },
  { id: 'ui', name: 'Componentes UI', line: 'Sangar Studio Core, con código HTML y React.', unit: ['componente', 'componentes'], home: ['components.html#sangar', 'Abrir la galería'] }
];

const json = async (path) => { const r = await fetch(path); if (!r.ok) throw new Error(`${path}: ${r.status}`); return r.json(); };
const clean = (s) => String(s).replace(/\p{Extended_Pictographic}\uFE0F?/gu, '').trim();
const text = (label, value) => value && { label, value: Array.isArray(value) ? value.join('\n') : String(value) };
const code = (label, value, action) => value && { label, value: String(value), copy: action || 'Copiar' };

export async function loadLibrary() {
  const names = ['vault-components', 'cosmos-atlas', 'prompts-library', 'animation-glossary', 'storyboard-templates', 'motion-generator', 'hero-frames-generator', 'after-effects-tools', 'ai-tools', 'ui-components'];
  const got = await Promise.allSettled(names.map((n) => json(`data/${n}.json`)));
  const d = {}, missing = [];
  got.forEach((r, i) => { if (r.status === 'fulfilled') d[names[i]] = r.value; else missing.push(names[i]); });
  if (missing.length === names.length) throw new Error('sin-datos');

  const lib = Object.fromEntries(ISLANDS.map((i) => [i.id, []]));
  const put = (island, id, o) => lib[island].push({ uid: `${island}:${id}`, id, island, ...o, fields: (o.fields || []).filter(Boolean) });

  const atlas = d['cosmos-atlas'];
  const cellOf = {};
  if (atlas) for (const g of Object.values(atlas.groups)) g.ids.forEach((id, i) => { cellOf[id] = { src: g.src, col: i % g.cols, row: Math.floor(i / g.cols), cols: g.cols, rows: g.rows }; });

  for (const c of d['vault-components'] || []) put('vault', c.id, {
    title: c.name, group: c.categoryLabel || c.category, sub: c.tagline, desc: c.description, cell: cellOf[c.id], poster: c.poster, video: c.video, demo: `${c.localDir}/index.html`,
    fields: [text('Dependencias', c.dependencies), code('Prompt para el agente', c.promptAgent, 'Copiar prompt')]
  });

  for (const p of d['prompts-library'] || []) put('prompts', p.id, {
    title: p.title, group: PROMPT_LABELS[p.category] || p.category, desc: p.description, tags: p.tags,
    fields: [code('Prompt en inglés', p.prompt_en, 'Copiar prompt'), code('Prompt en español', p.prompt_es, 'Copiar prompt'), code('Parámetros', p.parameters), text('Herramienta', p.recommended_tool), text('Consejo', p.tips)]
  });

  for (const g of d['animation-glossary'] || []) put('glosario', g.term.toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').slice(0, 40), {
    title: g.term, group: /^UX/.test(g.category) ? 'UX/UI' : g.category, desc: g.description, fields: [code('Fragmento para el prompt', g.promptSnippet, 'Copiar fragmento'), text('Cuándo usarlo', g.recommendedUse)]
  });
  for (const [id, title] of GUIDES) put('glosario', id, { title, group: 'Guías', desc: 'Guía completa del repositorio.', doc: `docs/${id}.md` });

  for (const s of d['storyboard-templates'] || []) put('storyboards', s.id, {
    title: clean(s.title), group: 'Storyboards', desc: s.description, tags: [s.duration, s.format],
    fields: s.shots.flatMap((x) => [text(x.name, [x.goal, x.camera && `Cámara: ${x.camera}`, x.audio && `Audio: ${x.audio}`].filter(Boolean)), code('Prompt del plano', x.promptIdea)])
  });
  const m = d['motion-generator'];
  const en = (list, id) => list?.find((x) => x.id === id)?.en;
  if (m) for (const p of m.presets) put('storyboards', p.id, {
    title: clean(p.name), group: 'Presets de vídeo', desc: p.subject, tags: [p.aspectRatio, m.targetEngines.find((e) => e.id === p.targetEngine)?.name].filter(Boolean),
    fields: [code('Ingredientes del preset', [en(m.projectTypes, p.projectType), en(m.visualStyles, p.style), en(m.motionDynamics, p.motion), en(m.cameraMovements, p.camera), en(m.lightingColor, p.lighting), en(m.tempos, p.tempo)].filter(Boolean).join(', '), 'Copiar ingredientes'), text('Consejo', p.tip)],
    link: ['index.html#generator', 'Montarlo en el generador']
  });
  const h = d['hero-frames-generator'];
  if (h) for (const p of h.presets) put('storyboards', p.id, {
    title: clean(p.name).replace(/^Hero Frame:\s*/, ''), group: 'Hero frames', desc: p.subject, tags: [p.aspectRatio],
    fields: [code('Ingredientes del preset', [en(h.engines, p.engine), en(h.lenses, p.lens), en(h.lighting, p.lighting), en(h.materials, p.material)].filter(Boolean).join(', '), 'Copiar ingredientes'), text('Consejo', p.tip)],
    link: ['index.html#heroframes', 'Montarlo en Hero Frames']
  });

  for (const e of d['after-effects-tools'] || []) put('expresiones', e.id, {
    title: e.name, group: 'Expresiones', desc: e.description, tags: [e.property], fields: [code('Expresión', e.code, 'Copiar expresión'), text('Cómo se usa', e.howToUse)]
  });
  for (const t of d['ai-tools'] || []) put('herramientas', t.id, {
    title: t.name, group: 'Herramientas', sub: t.category, desc: t.bestFor, tags: [t.developer, t.pricing].filter(Boolean), url: t.website,
    fields: [text('A favor', t.strengths), text('En contra', t.weaknesses), text('Cómo pedirle las cosas', t.promptingTip)]
  });
  for (const c of d['ui-components'] || []) put('ui', c.id, {
    title: c.name, group: UI_LABELS[c.category] || c.category, desc: c.description, tags: c.tags,
    fields: [code('Prompt para el agente', c.promptAgent, 'Copiar prompt'), code('HTML y CSS', c.codeHtml, 'Copiar código'), code('React', c.codeReact, 'Copiar código')]
  });

  return { lib, missing };
}

/** Agrupa conservando el orden de aparición. */
export function groupsOf(items) {
  const map = new Map();
  for (const it of items) { if (!map.has(it.group)) map.set(it.group, []); map.get(it.group).push(it); }
  return [...map].map(([name, list]) => ({ name, slug: slug(name), items: list }));
}

export const slug = (s) => String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'x';
export const fold = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

/* ---------- ideas propias ---------- */

/** Lo que se compara para saber si una idea ha cambiado. */
const PLAIN = ['title', 'note', 'group', 'url', 'ref', 'hidden'], OWN = [...PLAIN, 'image'];

/**
 * Con Notion conectado cada idea lleva `nid` (su página), `dirty` (campos sin subir) e `img`
 * (qué adjunto de Notion es su imagen). Sin Notion esos campos quedan vacíos.
 */
export const ideas = {
  list: [], cloud: false, gone: new Set(), key: IDEAS_KEY,
  /** Cada cuenta tiene su cajón en el navegador; sin cuenta, el de siempre. */
  load(who) {
    this.key = who ? `${IDEAS_KEY}:${who}` : IDEAS_KEY; this.gone.clear();
    try { const raw = JSON.parse(localStorage.getItem(this.key) || '[]'); this.list = Array.isArray(raw) ? raw.map(sane).filter(Boolean) : []; } catch { this.list = []; }
  },
  /** Devuelve false si el navegador no deja guardar (lleno o bloqueado). */
  save(next) {
    const put = (l) => { try { localStorage.setItem(this.key, JSON.stringify(l)); return true; } catch { return false; } };
    // Las imágenes que ya están en Notion se pueden volver a bajar: son lo primero que sobra.
    const ok = put(next) || (this.cloud && put(next.map((x) => (x.nid && x.img && !x.dirty.includes('image') ? { ...x, image: '', img: '' } : x))));
    if (ok || this.cloud) this.list = next;
    return ok || this.cloud;
  },
  upsert(idea) {
    const i = this.list.findIndex((x) => x.id === idea.id), old = this.list[i];
    const mine = old ? { ...old, ...idea, dirty: old.nid ? changed(old, idea) : [] } : { nid: '', img: '', dirty: [], ...idea };
    const next = this.list.slice(); if (i < 0) next.push(mine); else next[i] = mine;
    return this.save(next);
  },
  remove(id) { const x = this.list.find((y) => y.id === id); if (!this.save(this.list.filter((y) => y.id !== id))) return false; if (x?.nid) this.gone.add(x.nid); return true; },
  /** Suma las ideas de una copia; las que ya existen se actualizan. */
  merge(raw) {
    const incoming = (Array.isArray(raw) ? raw : raw?.ideas || []).map(sane).filter(Boolean);
    const map = new Map(this.list.map((x) => [x.id, x]));
    incoming.forEach((x) => { const old = map.get(x.id); map.set(x.id, { ...x, nid: old?.nid || '', img: old?.img || '', dirty: old?.nid ? changed(old, x) : [] }); });
    return this.save([...map.values()]) ? incoming.length : -1;
  },

  /** Lo escrito en este navegador antes de tener cuenta. */
  strays() { try { const raw = JSON.parse(localStorage.getItem(IDEAS_KEY) || '[]'); return this.key === IDEAS_KEY || !Array.isArray(raw) ? [] : raw.map(sane).filter(Boolean); } catch { return []; } },
  adopt() { const n = this.merge(this.strays()); if (n > 0) localStorage.removeItem(IDEAS_KEY); return n; },
  forget() { try { if (this.key !== IDEAS_KEY) localStorage.removeItem(this.key); } catch { /* bloqueado */ } },

  /* con Notion o con cuenta */
  pending() { return this.list.filter((x) => !x.nid || x.dirty.length); },
  patch(id, o) { const i = this.list.findIndex((x) => x.id === id); if (i < 0) return; const next = this.list.slice(); next[i] = { ...next[i], ...o }; this.save(next); },
  /** Junta lo que hay en Notion con lo que aún no ha subido. Devuelve true si algo ha cambiado. */
  absorb(rows) {
    const byNid = new Map(this.list.filter((x) => x.nid).map((x) => [x.nid, x])), loose = this.list.filter((x) => !x.nid), seen = new Set(), next = [];
    for (const r of rows) {
      seen.add(r.nid); if (this.gone.has(r.nid)) continue;
      const clean = sane({ ...r, id: r.client || `n${r.nid}` });
      let old = byNid.get(r.nid);
      // Un alta que se quedó sin respuesta puede haber llegado: es la misma idea, no otra.
      if (!old) { const k = loose.findIndex((x) => (r.client ? x.id === r.client : x.tried && PLAIN.every((f) => x[f] === clean[f]))); if (k >= 0) { old = loose.splice(k, 1)[0]; old = { ...old, dirty: OWN.filter((f) => (f === 'image' ? old.image && !r.file : old[f] !== clean[f])), img: old.image && r.file ? r.file.key : '' }; } }
      if (!old) { next.push({ ...clean, nid: r.nid, img: '', image: '', file: r.file }); continue; }
      const x = { ...old, nid: r.nid, tried: false, at: r.at || old.at, file: r.file, removed: clean.removed };
      for (const f of PLAIN) if (!old.dirty.includes(f)) x[f] = clean[f];
      if (!old.dirty.includes('image')) {
        const key = r.file?.key || '';
        if (old.img === '*') { if (key) x.img = key; else x.dirty = [...x.dirty, 'image']; } // recién subida: ahora se sabe cuál es
        else if (key !== old.img) { x.image = ''; x.img = ''; }
      }
      next.push(x);
    }
    // Borradas en Notion: se van de aquí, salvo que tengan cambios tuyos sin subir.
    for (const x of byNid.values()) if (!seen.has(x.nid) && x.dirty.length) next.push({ ...x, nid: '', img: '', dirty: [], file: null });
    next.push(...loose); next.sort((a, b) => a.at - b.at);
    for (const n of this.gone) if (!seen.has(n)) this.gone.delete(n);
    const face = (l) => JSON.stringify(l.map((x) => [x.id, x.nid, x.dirty, x.removed, ...OWN.map((f) => x[f])]));
    const moved = face(next) !== face(this.list); this.save(next); return moved;
  }
};
const changed = (old, x) => OWN.filter((f) => old.dirty.includes(f) || old[f] !== x[f]);

function sane(x) {
  if (!x || typeof x.title !== 'string' || !x.title.trim()) return null;
  const str = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  return {
    id: str(x.id, 60).replace(/[^\w-]/g, '') || newId(), title: str(x.title, 140), note: str(x.note, 20000), group: str(x.group, 60).trim() || 'Sin ordenar',
    url: safeUrl(x.url), image: /^data:image\/(jpeg|png|webp);base64,/.test(x.image || '') ? x.image : '', ref: str(x.ref, 120), at: Number(x.at) || Date.now(),
    nid: /^[0-9a-f]{32}$/.test(x.nid || '') ? x.nid : '', img: str(x.img, 60), dirty: Array.isArray(x.dirty) ? OWN.filter((f) => x.dirty.includes(f)) : [], tried: x.tried === true, hidden: x.hidden === true, removed: x.removed === true
  };
}
export const newId = () => `i${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
export function safeUrl(u) {
  if (typeof u !== 'string' || !u.trim()) return '';
  try { const p = new URL(/^[a-z][a-z0-9+.-]*:/i.test(u.trim()) ? u.trim() : `https://${u.trim()}`); return /^https?:$/.test(p.protocol) ? p.href : ''; } catch { return ''; }
}

export function ideaItems(find) {
  return ideas.list.map((x) => {
    const ref = x.ref ? find(x.ref) : null;
    return { uid: `ideas:${x.id}`, id: x.id, island: 'ideas', title: x.title, group: x.group, desc: x.note, image: x.image, url: x.url, ref, cell: x.image ? null : ref?.cell, own: x, fields: [] };
  });
}

/** Lo de otra persona: se mira y se copia, no se edita. */
export function guestItems(list, find) {
  return list.map((x) => {
    const ref = x.ref ? find(x.ref) : null;
    return { uid: `ideas:${x.id}`, id: x.id, island: 'ideas', title: x.title, group: x.group || 'Sin ordenar', desc: x.note, image: x.image, url: safeUrl(x.url), ref, cell: x.image ? null : ref?.cell, guest: x, fields: [] };
  });
}

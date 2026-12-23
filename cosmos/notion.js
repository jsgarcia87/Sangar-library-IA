/**
 * Cosmos — puente con Notion.
 * Solo funciona en la página publicada en Claude: usa el conector de Notion de quien la abre,
 * así que aquí no hay claves. En local `connect` devuelve null y las ideas siguen en el navegador.
 *
 * La base se indica en el HTML: <meta name="cosmos:notion" content="collection://…">
 * Columnas: Idea (título), Grupo, Nota, Recurso (texto), Enlace (URL), Imagen (archivos), Creada (fecha de creación).
 */
const SERVER = 'Notion';
const COLUMN = { title: 'Idea', note: 'Nota', group: 'Grupo', url: 'Enlace', ref: 'Recurso', image: 'Imagen' };
const FIELDS = Object.keys(COLUMN);
const MAX_SVG = 195000; // Notion admite 200 KiB por adjunto de texto

/* ---------- texto <-> Notion ---------- */

/** Notion lee Markdown: se escapan los signos para que la nota llegue tal cual se escribió. */
export const toNotion = (s) => String(s).replace(/([\\`*_~[\]<>$|{}^])/g, '\\$1').replace(/&(?=#?\w+;)/g, '&amp;');

/** Y devuelve el texto con etiquetas y escapes: aquí vuelve a ser texto plano. */
export function fromNotion(s) {
  s = String(s ?? ''); let out = '', i = 0;
  while (i < s.length) {
    const c = s[i];
    if (c === '\\' && i + 1 < s.length) { out += s[i + 1]; i += 2; continue; }
    if (c === '<') {
      const m = /^<(\/?[a-z][\w-]*)((?:\s[^>]*)?)>/i.exec(s.slice(i));
      if (m) { if (/^br$/i.test(m[1])) out += '\n'; i += m[0].length; continue; }
    }
    if (c === '[') {
      const m = /^\[((?:\\.|[^\]\\])*)\]\(((?:\\.|[^()\\]|\([^()]*\))*)\)/.exec(s.slice(i));
      if (m) { const label = fromNotion(m[1]), href = m[2].replace(/\\(.)/g, '$1'); out += !label || label === href ? href : `${label} (${href})`; i += m[0].length; continue; }
    }
    out += c; i += 1;
  }
  return out;
}

/* ---------- imágenes ---------- */

const load = (src) => new Promise((ok, no) => { const im = new Image(); im.onload = () => ok(im); im.onerror = () => no(new Error('imagen')); im.src = src; });
async function jpeg(src, side, q) {
  const im = await load(src), w = im.naturalWidth || side, h = im.naturalHeight || side, k = Math.min(1, side / w, side / h);
  const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
  const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height);
  return { url: c.toDataURL('image/jpeg', q), w: c.width, h: c.height };
}
/** El conector solo sube texto, así que la foto viaja dentro de un SVG. */
async function wrap(image) {
  for (const [side, q] of [[720, 0.78], [720, 0.62], [640, 0.55], [520, 0.5], [400, 0.45]]) {
    const { url, w, h } = await jpeg(image, side, q);
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><image width="${w}" height="${h}" xlink:href="${url}"/></svg>`;
    if (svg.length <= MAX_SVG) return svg;
  }
  throw new Error('imagen');
}
const base64 = (text) => { const b = new TextEncoder().encode(text); let s = ''; for (let i = 0; i < b.length; i += 8192) s += String.fromCharCode(...b.subarray(i, i + 8192)); return btoa(s); };
async function unwrap(content) {
  for (const b of content || []) {
    const r = b.resource || {}, svg = [r.text, b.text].find((t) => typeof t === 'string' && t.includes('<svg'));
    if (svg) {
      const own = /href="(data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/=]+)"/.exec(svg);
      return own ? own[1] : (await jpeg(`data:image/svg+xml;base64,${base64(svg.slice(svg.indexOf('<svg')))}`, 720, 0.78)).url;
    }
    const data = b.type === 'image' ? b.data : r.blob, mime = b.mimeType || r.mimeType || '';
    if (data && /^image\/[\w.+-]+$/.test(mime)) return (await jpeg(`data:${mime};base64,${data}`, 720, 0.78)).url;
  }
  throw new Error('imagen');
}
/** De la columna Imagen saca la primera imagen subida: { key, file }. */
function imageOf(value) {
  let list = value; if (typeof value === 'string') { try { list = JSON.parse(value); } catch { list = []; } }
  for (const f of Array.isArray(list) ? list : []) {
    try {
      const { source, permissionRecord: p } = JSON.parse(decodeURIComponent(String(f).replace(/^file:\/\//, '')));
      const [, id, name] = /^attachment:([\w-]+):(.*)$/.exec(source);
      if (/\.(png|jpe?g|webp|gif|svg|avif)$/i.test(name)) return { key: id, file: `notion-file-block://${p.id}/${id}?space_id=${p.spaceId}&name=${encodeURIComponent(name)}` };
    } catch { /* no es un archivo subido */ }
  }
  return null;
}

/* ---------- conexión ---------- */

const payloadOf = (r) => { let p = r?.payload ?? r?.structuredContent; if (p === undefined) p = r?.content?.find((b) => b.type === 'text')?.text; if (typeof p === 'string') { try { p = JSON.parse(p); } catch { /* texto */ } } return p; };
const pageId = (url) => /([0-9a-f]{32})(?:[?#]|$)/i.exec(String(url).replace(/-/g, ''))?.[1].toLowerCase() || '';
const bad = (message) => Object.assign(new Error(message), { code: 'bad_shape' });

export async function connect() {
  const source = document.querySelector('meta[name="cosmos:notion"]')?.content;
  if (!source || !window.claude?.use) return null;
  const mcp = await window.claude.use('mcp').catch(() => null);
  if (!mcp) return null;
  const call = (tool, input, options) => mcp.callTool(SERVER, `notion-${tool}`, input, options);

  async function properties(idea, fields) {
    const p = {}; let lost = false, img;
    for (const f of fields.filter((k) => COLUMN[k])) {
      if (f === 'image') {
        if (!idea.image) { p[COLUMN.image] = null; img = ''; continue; }
        try {
          const up = payloadOf(await call('create-attachment', { filename: 'idea.svg', content: await wrap(idea.image) }));
          if (!up?.file_upload_id) throw bad('adjunto'); p[COLUMN.image] = [{ type: 'file_upload', file_upload: { id: up.file_upload_id } }];
        } catch { lost = true; } // la idea se guarda aunque la foto no suba
      } else if (f === 'url') p[COLUMN.url] = idea.url || null;
      else p[COLUMN[f]] = idea[f] ? toNotion(idea[f]) : null;
    }
    return { p, lost, img };
  }

  return {
    words: { busy: 'Hablando con Notion…', ok: 'Al día con Notion', up: 'Subir a Notion', gone: 'Idea en la papelera de Notion', photo: 'La idea está en Notion, pero su imagen no ha subido.', keep: 'Notion no ha dejado borrarla. La idea vuelve.' },
    explain, linkOf,
    /** Todas las filas, o un error: nunca una lista a medias. */
    async pull() {
      const rows = []; let cursor;
      for (let n = 0; n < 50; n++) {
        const r = payloadOf(await call('query-data-sources', { data: { mode: 'rows', data_source_url: source, limit: 100, ...(cursor && { start_cursor: cursor }) } }, { cache: false }));
        if (!Array.isArray(r?.results)) throw bad('filas');
        for (const x of r.results) {
          const nid = pageId(x.url); if (!nid) throw bad('fila');
          rows.push({ nid, title: fromNotion(x[COLUMN.title]).trim() || 'Sin título', note: fromNotion(x[COLUMN.note]), group: fromNotion(x[COLUMN.group]).trim(), url: x[COLUMN.url] || '', ref: fromNotion(x[COLUMN.ref]).trim(), at: Date.parse(x.Creada) || 0, file: imageOf(x[COLUMN.image]) });
        }
        if (!r.has_more) return rows;
        if (!r.next_cursor || r.next_cursor === cursor) throw bad('cursor'); cursor = r.next_cursor;
      }
      throw bad('demasiadas filas');
    },
    async create(idea) {
      const { p, lost } = await properties(idea, FIELDS.filter((f) => idea[f]));
      const r = payloadOf(await call('create-pages', { parent: { type: 'data_source_id', data_source_id: source.replace('collection://', '') }, pages: [{ properties: p }] }));
      const nid = pageId(r?.pages?.[0]?.url || r?.pages?.[0]?.id || ''); if (!nid) throw bad('página');
      return { nid, lost };
    },
    async update(idea, fields) {
      const { p, lost } = await properties(idea, fields);
      if (Object.keys(p).length) await call('update-page', { page_id: idea.nid, command: 'update_properties', properties: p });
      return { lost };
    },
    /** A la papelera de Notion. Solo se llama tras el «¿Seguro?» del panel. */
    async remove(nid) { await call('delete-pages', { page_ids: [nid], user_confirmed: true }); },
    async image(file) { const r = await call('get-file-content', { file }, { cache: false }); return unwrap(r.content); }
  };
}

const linkOf = (nid) => `https://app.notion.com/p/${nid}`;

/** Cada fallo tiene un arreglo distinto; se dice cuál. */
function explain(e) {
  switch (e?.code) {
    case 'needs_reauth': return 'Tu sesión de Notion ha caducado. Vuelve a conectarlo en los ajustes de Claude, en Conectores.';
    case 'server_not_connected': case 'server_not_found': return 'Notion no está conectado. Conéctalo en los ajustes de Claude, en Conectores.';
    case 'selection_required': return 'Tienes más de un Notion conectado. Elige cuál usar.';
    case 'approval_required': case 'consent_required': case 'not_in_manifest': case 'not_granted': case 'cancelled': return 'Falta tu permiso para usar Notion en esta página.';
    case 'blocked_by_policy': return 'Notion no deja hacer esto desde aquí.';
    case 'server_unavailable': case 'rate_limited': case 'upstream_error': return 'Notion no responde ahora mismo.';
    case 'tool_error': return 'Notion ha rechazado la operación. Mira si la base «Ideas del Cosmos» sigue ahí.';
    case 'held_export': return e.message || 'Notion no está disponible en esta vista.';
    default: return 'No se ha podido hablar con Notion.';
  }
}

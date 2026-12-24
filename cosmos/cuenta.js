/**
 * Cosmos — cuentas propias (api/). Tiene la misma forma que el puente de Notion:
 * pull, create, update, remove e image; así el resto del código no distingue dónde se guarda.
 * Sin API (servidor de Python, GitHub Pages) `whoami` devuelve null y no se enseña nada.
 */
const base = document.querySelector('meta[name="cosmos:api"]')?.content;

export async function api(route, body) {
  let r, d = null;
  try {
    r = await fetch(`${base}?r=${route}`, body ? { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Cosmos': '1' }, body: JSON.stringify(body) } : {});
    d = await r.json();
  } catch { /* sin red, o no hay PHP */ }
  if (!d || !r.ok) throw Object.assign(new Error(d?.mensaje || 'El servidor no responde ahora mismo.'), { code: d?.error || 'red' });
  return d;
}

/** { usuario, registro } o null si aquí no hay cuentas. */
export async function whoami() {
  if (!base) return null;
  const slow = new Promise((ok) => { setTimeout(ok, 5000, null); });
  return Promise.race([api('yo').then((d) => ('usuario' in d ? d : null)).catch(() => null), slow]);
}

const toRow = (r) => ({ nid: r.id, client: r.client, title: r.title, note: r.note, group: r.group, url: r.url, ref: r.ref, at: r.at, hidden: r.hidden, removed: r.removed, file: r.image ? { key: r.image, file: r.image } : null });
/** La isla de otra persona, para mirarla: { isla, recursos } o null si no existe, no es pública o aquí no hay cuentas. */
export async function visit(address) {
  if (!base) return null;
  const d = await api(`visita&isla=${encodeURIComponent(address)}`).catch(() => null); if (!Array.isArray(d?.recursos)) return null;
  return { isla: d.isla, recursos: d.recursos.map((r) => ({ ...r, image: r.image && imageUrl(r.image) })) };
}
const imageUrl = (id) => `${base}?r=imagen&id=${encodeURIComponent(id)}`;
export async function download(url) { const r = await fetch(url); if (!r.ok) throw new Error('imagen'); return readBlob(await r.blob()); }

const pickFields = (idea, fields) => Object.fromEntries(fields.map((f) => [f, idea[f]]));
const readBlob = (b) => new Promise((ok, no) => { const f = new FileReader(); f.onload = () => ok(f.result); f.onerror = no; f.readAsDataURL(b); });

export const account = {
  words: { busy: 'Guardando…', ok: 'Guardado en tu cuenta', up: 'Subir a mi cuenta', gone: 'Recurso borrado', photo: 'El recurso está guardado, pero su imagen no ha subido.', keep: 'No se ha podido borrar. El recurso vuelve.' },
  explain: (e) => e?.message || 'El servidor no responde ahora mismo.',
  linkOf: null,
  async pull() { const d = await api('recursos'); if (!Array.isArray(d.recursos)) throw new Error('El servidor ha contestado algo raro.'); return d.recursos.map(toRow); },
  async create(x) { const d = await api('recurso', { client: x.id, at: x.at, ...pickFields(x, ['title', 'note', 'group', 'url', 'ref', 'hidden', ...(x.image ? ['image'] : [])]) }); return { nid: d.id, lost: d.imagenPerdida }; },
  async update(x, fields) { const d = await api('recurso', { id: x.nid, ...pickFields(x, fields) }); return { lost: d.imagenPerdida }; },
  async remove(nid) { await api('recurso-borrar', { id: nid }); },
  image: (id) => download(imageUrl(id))
};

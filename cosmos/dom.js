/** Cosmos — lo mínimo para montar interfaz sin librerías. */
export const $ = (id) => document.getElementById(id);
export const el = (tag, props = {}, ...kids) => {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) { if (v == null || v === false) continue; if (k === 'class') n.className = v; else if (k.startsWith('on')) n.addEventListener(k.slice(2), v); else if (k in n && k !== 'list') n[k] = v; else n.setAttribute(k, v); }
  n.append(...kids.flat().filter((k) => k != null && k !== false)); return n;
};
export const icon = (d) => { const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); const p = document.createElementNS(s.namespaceURI, 'path'); p.setAttribute('d', d); s.append(p); return s; };
let toastTimer;
export function toast(t) { const n = $('toast'); n.textContent = t; n.classList.add('is-on'); clearTimeout(toastTimer); toastTimer = setTimeout(() => n.classList.remove('is-on'), 2600); }

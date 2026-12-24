/** Cosmos — denunciar una isla pública o uno de sus recursos. Con o sin cuenta. */
import { $, el, icon, toast } from './dom.js';
import { api } from './cuenta.js';

const WHY = { ilegal: 'Es ilegal', odio: 'Odio o acoso', sexual: 'Sexual o violento', derechos: 'Usa algo mío sin permiso', datos: 'Enseña datos de alguien', spam: 'Spam o engaño', otro: 'Otra cosa' };

/** @param item recurso denunciado; sin él, se denuncia la isla entera. */
export function openReport({ isla, nombre, item, email = '' }) {
  const d = $('account'), error = el('p', { class: 'form__error', role: 'alert', hidden: true }), send = el('button', { type: 'submit', class: 'solid' }, 'Enviar denuncia');
  const fail = (t, where) => { error.textContent = t; error.hidden = false; where?.focus(); };
  const form = el('form', { class: 'form', noValidate: true, onsubmit: async (e) => {
    e.preventDefault(); error.hidden = true; const f = form.elements, motivo = f.motivo.value;
    if (!motivo) { fail('Elige qué pasa.', f.motivo[0]); return; }
    if (motivo === 'otro' && !f.detalle.value.trim()) { fail('Cuéntanos qué pasa.', f.detalle); return; }
    send.disabled = true;
    try { await api('denuncia', { isla, recurso: item?.id || '', motivo, detalle: f.detalle.value, email: f.email.value }); d.close(); toast('Denuncia enviada. La revisaremos.'); } catch (x) { fail(x.message); } finally { send.disabled = false; }
  } },
  el('div', { class: 'form__head' }, el('h2', { id: 'account-title' }, item ? 'Denunciar recurso' : 'Denunciar isla'), el('button', { type: 'button', class: 'icon', 'aria-label': 'Cerrar', onclick: () => d.close() }, icon('M6 6l12 12M18 6 6 18'))),
  el('p', { class: 'form__ref' }, item ? `«${item.title}», en «${nombre}».` : `«${nombre}» y todo lo que enseña.`),
  el('fieldset', { class: 'why' }, el('legend', {}, 'Qué pasa'), el('div', { class: 'picks' }, Object.entries(WHY).map(([k, t]) => el('label', { class: 'pick' }, el('input', { type: 'radio', name: 'motivo', value: k }), el('span', {}, t))))),
  el('label', {}, 'Detalles', el('textarea', { name: 'detalle', rows: 3, maxLength: 1000 })),
  el('label', {}, 'Tu correo, si quieres que te digamos qué decidimos', el('input', { name: 'email', type: 'email', maxLength: 190, autocomplete: 'email', value: email })),
  error,
  el('div', { class: 'form__foot form__foot--split' }, el('a', { class: 'link', href: 'privacidad.php', target: '_blank', rel: 'noopener' }, 'Privacidad'), send));
  d.replaceChildren(form); if (!d.open) d.showModal(); form.elements.motivo[0].focus();
}

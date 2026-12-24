/**
 * Cosmos — la puerta y el taller: entrar, crear la cuenta y dar forma a la isla.
 * No toca el mundo ni las ideas; avisa a main.js con `on`.
 */
import { $, el, icon, toast } from './dom.js';
import { SHAPES, SKIES, skyOf } from './islands.js';
import { api } from './cuenta.js';
import { slug } from './data.js';

const X = 'M6 6l12 12M18 6 6 18';
let on, signup = 'cerrado', user = null, draft = null, back = null;

export function setupAccount(who, handlers) {
  on = handlers; signup = who.registro; user = who.usuario;
  $('open-account').hidden = false; $('open-account').onclick = () => (!user ? openDoor('entrar') : on.touring() ? location.assign(location.pathname + '#ideas') : openWorkshop()); face();
}
export function setUser(u) { user = u; face(); }
function face() { const t = user ? 'Mi isla' : 'Entrar'; $('open-account').querySelector('span').textContent = t; $('open-account').setAttribute('aria-label', t); }

/* ---------- la puerta ---------- */

const FIELD = {
  nombre: () => ['Nombre de tu isla', { name: 'nombre', type: 'text', maxLength: 40, required: true, autocomplete: 'off' }],
  email: (v) => ['Correo', { name: 'email', type: 'email', maxLength: 190, required: true, autocomplete: 'username', value: v }],
  actual: () => ['Contraseña', { name: 'clave', type: 'password', required: true, autocomplete: 'current-password' }],
  nueva: () => ['Contraseña', { name: 'clave', type: 'password', required: true, autocomplete: 'new-password' }, 'Mínimo 10 caracteres.'],
  invitacion: () => ['Código de invitación', { name: 'invitacion', type: 'text', required: true, autocomplete: 'off' }]
};
const DOORS = {
  entrar: { title: 'Entra en tu isla', fields: () => ['email', 'actual'], go: 'Entrar', wait: 'Entrando…', links: () => [signup !== 'cerrado' && ['registro', 'Crear mi isla'], ['olvido', 'He olvidado la contraseña']] },
  registro: { title: 'Crea tu isla', fields: () => ['nombre', 'email', 'nueva', signup === 'invitacion' && 'invitacion'], go: 'Crear mi isla', wait: 'Creando…', links: () => [['entrar', 'Ya tengo una']] },
  verificar: { title: 'Confirma tu correo', fields: () => ['actual'], go: 'Confirmar y entrar', wait: 'Confirmando…', links: () => [['olvido', 'He olvidado la contraseña'], ['entrar', 'Pedir otro enlace']] },
  olvido: { title: 'Cambia la contraseña', fields: () => ['email'], go: 'Enviarme un enlace', wait: 'Enviando…', links: () => [['entrar', 'Volver a entrar']] },
  clave: { title: 'Elige otra contraseña', fields: () => ['nueva'], go: 'Cambiar contraseña', wait: 'Cambiando…', links: () => [] }
};

export function openDoor(mode, { email = '', note = '', token = '' } = {}) {
  const d = $('account'), m = DOORS[mode], error = el('p', { class: 'form__error', role: 'alert', hidden: true });
  const submit = el('button', { type: 'submit', class: 'solid' }, m.go);
  const form = el('form', { class: 'form', noValidate: true, onsubmit: async (e) => {
    e.preventDefault(); const v = Object.fromEntries(new FormData(form)); error.hidden = true;
    const empty = [...form.elements].find((i) => i.required && !i.value.trim()); if (empty) { fail(`Falta un dato: ${empty.dataset.name}.`); empty.focus(); return; }
    submit.disabled = true; submit.textContent = m.wait;
    try { await knock[mode](v, token); } catch (x) { fail(x.message); } finally { submit.disabled = false; submit.textContent = m.go; }
  } },
  el('div', { class: 'form__head' }, el('h2', { id: 'account-title' }, m.title), el('button', { type: 'button', class: 'icon', 'aria-label': 'Cerrar', onclick: () => d.close() }, icon(X))),
  note && el('p', { class: 'form__ref' }, note),
  m.fields().filter(Boolean).map((f) => { const [label, props, hint] = FIELD[f](email); return el('label', {}, label, el('input', { ...props, 'data-name': label.toLowerCase() }), hint && el('small', {}, hint)); }),
  mode === 'registro' && el('small', {}, 'Al crear tu isla confirmas que tienes 14 años o más. ', el('a', { href: 'privacidad.php', target: '_blank', rel: 'noopener' }, 'Cómo tratamos tus datos')),
  error,
  el('div', { class: 'form__foot form__foot--split' }, el('div', { class: 'form__links' }, m.links().filter(Boolean).map(([to, t]) => el('button', { type: 'button', class: 'link', onclick: () => openDoor(to, { email: form.elements.email?.value || '', note: mode === 'verificar' && to === 'entrar' ? 'Entra con tu contraseña y te mandamos un enlace nuevo.' : '' }) }, t))), submit));
  const fail = (t) => { error.textContent = t; error.hidden = false; };
  d.replaceChildren(form); if (!d.open) d.showModal();
  ([...form.elements].find((i) => i.tagName === 'INPUT' && !i.value) || submit).focus();
}
function tell(title, text) {
  const d = $('account'), ok = el('button', { type: 'button', class: 'solid', onclick: () => d.close() }, 'Entendido');
  d.replaceChildren(el('div', { class: 'form' }, el('div', { class: 'form__head' }, el('h2', { id: 'account-title' }, title)), el('p', {}, text), el('div', { class: 'form__foot' }, ok))); if (!d.open) d.showModal(); ok.focus();
}
const knock = {
  async verificar(v, token) { const { usuario } = await api('verificar', { ...v, token }); $('account').close(); setUser(usuario); on.enter(usuario); },
  async entrar(v) { const { usuario } = await api('entrar', v); $('account').close(); setUser(usuario); on.enter(usuario); },
  async registro(v) { await api('registro', v); tell('Mira tu correo', `Hemos enviado un enlace a ${v.email.trim()}. Ábrelo y escribe tu contraseña para estrenar tu isla. Si no llega, mira en spam.`); },
  async olvido(v) { await api('olvido', v); tell('Mira tu correo', `Si ${v.email.trim()} tiene una isla, le hemos enviado un enlace para cambiar la contraseña. Vale una hora.`); },
  async clave(v, token) { const { email } = await api('clave', { ...v, token }); openDoor('entrar', { email, note: 'Contraseña cambiada. Ya puedes entrar con ella.' }); }
};

/** Enlaces de los correos: #cuenta/verificar/… y #cuenta/clave/…  Devuelve true si se ha hecho cargo. */
export function doorway() {
  const m = /^#cuenta\/(verificar|clave)\/([0-9a-f]{64})$/.exec(location.hash); if (!m) return false;
  history.replaceState(null, '', location.pathname + location.search); // el enlace no se queda en el historial
  openDoor(m[1], { token: m[2], note: m[1] === 'verificar' ? 'Escribe la contraseña que elegiste al crear la isla.' : '' });
  return true;
}

/* ---------- el taller ---------- */

export const workshopOpen = () => !$('workshop').hidden;
export function openWorkshop() {
  back = document.activeElement; draft = { ...user.isla }; on.visit();
  const p = $('workshop'), error = el('p', { class: 'form__error', role: 'alert', hidden: true }), fail = (t) => { error.textContent = t; error.hidden = false; };
  const choices = (name, list, paint) => el('div', { class: `picks picks--${name}` }, Object.entries(list).map(([k, [label]]) => el('label', { class: 'pick' }, el('input', { type: 'radio', name, value: k, checked: draft[name] === k, onchange: () => { draft[name] = k; on.dress(draft); } }), paint?.(k), el('span', {}, label))));
  const save = el('button', { type: 'submit', class: 'solid' }, 'Guardar isla');
  const form = el('form', { class: 'workshop__form', noValidate: true, onsubmit: async (e) => {
    e.preventDefault(); draft.nombre = form.elements.nombre.value.trim(); if (!draft.nombre) { fail('Ponle un nombre a tu isla.'); form.elements.nombre.focus(); return; }
    save.disabled = true; error.hidden = true;
    try { const { isla } = await api('isla', draft); user = { ...user, isla: { ...user.isla, ...isla } }; draft = null; on.dress(isla); closeWorkshop(); toast('Isla guardada'); } catch (x) { if (x.code === 'sesion') { closeWorkshop(); openDoor('entrar', { email: user.email, note: x.message }); } else fail(x.message); } finally { save.disabled = false; }
  } },
  el('label', { class: 'workshop__name' }, 'Nombre', el('input', { name: 'nombre', type: 'text', maxLength: 40, value: draft.nombre, autocomplete: 'off' })),
  el('fieldset', {}, el('legend', {}, 'Arquitectura'), choices('forma', SHAPES)),
  el('fieldset', {}, el('legend', {}, 'Cielo'), choices('cielo', SKIES, (k) => el('i', { 'aria-hidden': 'true', style: `background:linear-gradient(${skyOf(k).join(',')})` }))),
  error, save);

  const leave = el('button', { type: 'button', class: 'ghost', onclick: async () => {
    leave.disabled = true; const n = leave.dataset.sure ? 0 : await on.flush();
    if (n) { leave.disabled = false; leave.dataset.sure = '1'; leave.textContent = `${n === 1 ? 'Queda 1 recurso' : `Quedan ${n} recursos`} sin subir. ¿Salir y perderlos?`; return; }
    try { await api('salir', {}); } catch (x) { leave.disabled = false; toast(x.message); return; }
    draft = null; closeWorkshop(); setUser(null); on.leave(); toast('Has salido');
  } }, 'Salir');
  const bye = el('form', { class: 'workshop__bye', noValidate: true, hidden: true, onsubmit: async (e) => {
    e.preventDefault(); try { await api('borrar-cuenta', { clave: bye.elements.clave.value }); draft = null; closeWorkshop(); setUser(null); on.leave(); toast('Cuenta borrada'); } catch (x) { bye.querySelector('p').textContent = x.message; }
  } }, el('p', { role: 'alert' }, 'Se borran tu isla y todos tus recursos. No se puede deshacer. Escribe tu contraseña para confirmarlo.'), el('input', { name: 'clave', type: 'password', autocomplete: 'current-password', 'aria-label': 'Contraseña' }), el('button', { type: 'submit', class: 'ghost' }, 'Borrar mi cuenta para siempre'));

  p.replaceChildren(
    el('div', { class: 'detail__nav' }, el('span', {}, 'Los cambios se ven al momento'), el('button', { type: 'button', class: 'icon', 'aria-label': 'Cerrar', onclick: closeWorkshop }, icon(X))),
    el('h2', {}, 'Mi isla'), form,
    el('section', { class: 'field' }, el('h3', {}, 'Compartir'), share()),
    el('section', { class: 'field' }, el('h3', {}, 'Cuenta'), el('p', {}, user.email), el('div', { class: 'detail__actions' }, user.admin && el('a', { class: 'ghost', href: 'admin.html' }, 'Administrar'), leave, el('button', { type: 'button', class: 'ghost', onclick: () => { bye.hidden = !bye.hidden; if (!bye.hidden) bye.elements.clave.focus(); } }, 'Borrar cuenta')), el('p', {}, el('a', { href: 'privacidad.php', target: '_blank', rel: 'noopener' }, 'Privacidad')), bye));
  p.hidden = false; p.scrollTop = 0; on.panel(); p.focus({ preventScroll: true });
}
const linkTo = (d) => `${location.origin}${location.pathname}?isla=${d}`;
const many = (n) => (n === 1 ? '1 recurso' : `${n} recursos`);

/** Abrir la isla a visitas. Se dice qué se va a ver antes de publicar, no después. */
function share(editing = false) {
  const box = el('div', { class: 'share' }), { publica, direccion } = user.isla, { seen, hidden } = on.count();
  const again = (e) => { const s = share(e); box.replaceWith(s); s.querySelector('input, a, button')?.focus(); };
  const error = el('p', { class: 'form__error', role: 'alert', hidden: true });
  const send = async (body, done, button) => {
    button.disabled = true; error.hidden = true;
    try { const { isla } = await api('publicar', body); user = { ...user, isla: { ...user.isla, ...isla } }; on.shared(isla); toast(done); again(false); } catch (x) { error.textContent = x.message; error.hidden = false; button.disabled = false; }
  };
  const what = `${seen ? `${seen === 1 ? 'Se verá' : 'Se verán'} ${many(seen)}, con sus notas, enlaces e imágenes.` : 'Aún no hay recursos a la vista.'} ${hidden ? `${hidden === 1 ? 'Queda fuera 1, marcado' : `Quedan fuera ${hidden}, marcados`} «Solo para mí».` : 'Los que marques «Solo para mí» quedan fuera.'}`;
  if (publica && !editing) {
    const off = el('button', { type: 'button', class: 'ghost', onclick: () => send({ publica: false }, 'Tu isla vuelve a ser privada', off) }, 'Dejar de compartir');
    box.append(el('p', {}, `Tu isla es pública. ${what}`), el('a', { href: linkTo(direccion), target: '_blank', rel: 'noopener' }, linkTo(direccion).replace(/^https?:\/\//, '')), error,
      el('div', { class: 'detail__actions' }, el('button', { type: 'button', class: 'solid', onclick: () => on.copy(linkTo(direccion)) }, 'Copiar enlace'), el('button', { type: 'button', class: 'ghost', onclick: () => again(true) }, 'Cambiar dirección'), off));
  } else if (editing) {
    const go = el('button', { type: 'submit', class: 'solid' }, publica ? 'Guardar dirección' : 'Publicar isla');
    const form = el('form', { class: 'share', noValidate: true, onsubmit: (e) => { e.preventDefault(); const i = form.elements.direccion; i.value = i.value.trim() ? slug(i.value) : ''; send({ publica: true, direccion: i.value }, publica ? 'Dirección cambiada' : 'Isla publicada', go); } },
      el('p', {}, publica ? 'El enlace de ahora dejará de funcionar.' : `La podrá ver cualquiera que tenga la dirección, sin cuenta. ${what}`),
      el('label', {}, 'Dirección', el('input', { name: 'direccion', type: 'text', maxLength: 60, autocomplete: 'off', spellcheck: false, autocapitalize: 'none', value: direccion || slug(user.isla.nombre).slice(0, 40).replace(/-$/, '') })), error,
      el('div', { class: 'detail__actions' }, go, el('button', { type: 'button', class: 'ghost', onclick: () => again(false) }, 'Cancelar')));
    box.append(form);
  } else if (user.isla.vetada) box.append(el('p', {}, 'La administración ha cerrado tu isla a las visitas. Tú la sigues usando igual.'));
  else box.append(el('p', {}, 'Ahora solo la ves tú.'), el('button', { type: 'button', class: 'ghost', onclick: () => again(true) }, 'Hacerla pública'));
  return box;
}

/** Cerrar sin guardar devuelve la isla a como estaba. */
export function closeWorkshop() {
  const p = $('workshop'); if (p.hidden) return; p.hidden = true; p.replaceChildren(); on.panel();
  if (draft && user && (draft.forma !== user.isla.forma || draft.cielo !== user.isla.cielo)) on.dress(user.isla);
  draft = null; if (back?.isConnected) back.focus();
}

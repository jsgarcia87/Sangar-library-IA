/**
 * Cosmos — panel de administración (admin.html).
 * Quién puede entrar lo decide el servidor en cada petición; aquí solo se pinta.
 * Cada vista tiene su dirección (#usuarios/12) para poder volver a ella o recargarla.
 */
import { $, el, toast } from './dom.js';
import { api } from './cuenta.js';

const TABS = { resumen: 'Resumen', usuarios: 'Usuarios', contenido: 'Contenido', denuncias: 'Denuncias', registro: 'Registro', actividad: 'Actividad' };
const STATE = { activa: 'Activa', 'sin-confirmar': 'Sin confirmar', suspendida: 'Suspendida' };
const DONE = {
  alta: 'Creó su cuenta', confirmada: 'Confirmó su correo', entrada: 'Entró', clave: 'Cambió la contraseña', publicada: 'Hizo pública su isla', cerrada: 'Dejó de compartir su isla', borrada: 'Una cuenta se borró a sí misma', 'admin-denuncia': 'Denuncia resuelta',
  'admin-suspender': 'Cuenta suspendida', 'admin-reactivar': 'Cuenta reactivada', 'admin-sesiones': 'Sesiones cerradas', 'admin-vetar': 'Isla cerrada a las visitas', 'admin-permitir': 'Isla con permiso para publicarse', 'admin-confirmar': 'Correo confirmado a mano', 'admin-reenviar': 'Enlace de confirmación reenviado', 'admin-borrar': 'Cuenta borrada',
  'admin-retirar': 'Recurso retirado', 'admin-reponer': 'Recurso repuesto', 'admin-registro': 'Registro cambiado', 'admin-codigo': 'Código de invitación cambiado'
};
const WHY = { ilegal: 'Es ilegal', odio: 'Odio o acoso', sexual: 'Sexual o violento', derechos: 'Usa algo suyo sin permiso', datos: 'Enseña datos de alguien', spam: 'Spam o engaño', otro: 'Otra cosa' };
const RULED = { retirar: 'Recurso retirado', vetar: 'Isla cerrada', descartar: 'Descartada', hecho: 'Ya no estaba a la vista' };
const MODE = { invitacion: 'Con invitación', abierto: 'Abierto', cerrado: 'Cerrado' };

const nf = new Intl.NumberFormat('es'), num = (n) => nf.format(n);
const size = (b) => (b < 1048576 ? `${num(Math.round(b / 1024))} KB` : `${new Intl.NumberFormat('es', { maximumFractionDigits: 1 }).format(b / 1048576)} MB`);
const day = new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' }), full = new Intl.DateTimeFormat('es', { dateStyle: 'medium', timeStyle: 'short' });
const when = (iso, f = day) => (iso ? el('time', { datetime: new Date(iso).toISOString(), title: full.format(new Date(iso)) }, f.format(new Date(iso))) : '—');
const many = (n, one, more) => `${num(n)} ${n === 1 ? one : more}`;
const query = (o) => Object.entries(o).filter(([, v]) => v).map(([k, v]) => `&${k}=${encodeURIComponent(v)}`).join('');

let me = null, turn = 0;

/* ---------- armazón ---------- */

const at = () => { const [path, q = ''] = location.hash.slice(1).split('?'), [tab, id] = path.split('/'); return { tab: TABS[tab] ? tab : 'resumen', id: /^\d+$/.test(id || '') ? id : '', f: Object.fromEntries(new URLSearchParams(q)) }; };
const link = (tab, id, f = {}) => { const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v)).toString(); return `#${tab}${id ? `/${id}` : ''}${q ? `?${q}` : ''}`; };

async function draw(focus) {
  const mine = ++turn, { tab, id, f } = at(), view = $('view');
  $('tabs').hidden = !me; $('me').replaceChildren(...(me ? [me.email, el('button', { type: 'button', class: 'link', onclick: leave }, 'Salir')] : []));
  $('tabs').replaceChildren(...Object.entries(TABS).map(([k, t]) => el('a', { href: `#${k}`, 'aria-current': k === tab ? 'page' : null }, t)));
  document.fonts.ready.then(() => { const n = $('tabs'), a = n.querySelector('[aria-current]'); if (a) n.scrollLeft = a.offsetLeft - n.offsetLeft - (n.clientWidth - a.offsetWidth) / 2; });
  if (!me) { view.replaceChildren(door()); return; }
  view.setAttribute('aria-busy', 'true');
  let page;
  try { page = await (tab === 'usuarios' && id ? person(id) : VIEW[tab](f)); } catch (e) {
    if (mine !== turn) return;
    if (e.code === 'sesion') { me = null; draw(); return; }
    page = [el('h1', {}, TABS[tab]), el('p', { class: 'bad', role: 'alert' }, e.message), el('button', { type: 'button', class: 'ghost', onclick: () => draw() }, 'Reintentar')];
  }
  if (mine !== turn) return; // ya estás en otra sección
  const typing = document.activeElement?.id === 'search' ? document.activeElement.selectionStart : -1;
  view.removeAttribute('aria-busy'); view.replaceChildren(...page.flat().filter(Boolean)); document.title = `${view.querySelector('h1').textContent} · Administración`;
  if (typing >= 0 && $('search')) { $('search').focus(); $('search').setSelectionRange(typing, typing); } else if (focus) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
}

async function leave() { try { await api('salir', {}); me = null; draw(); } catch (e) { toast(e.message); } }

/** Hace algo en el servidor y repinta. Si falla, lo dice y no finge que ha ido bien. */
async function act(route, body, done, button) {
  if (button) button.disabled = true;
  try { await api(route, body); toast(done); await draw(); return true; } catch (e) { if (button) button.disabled = false; toast(e.message); return false; }
}

/** Pide confirmación contando qué va a pasar. Con `secret`, además la contraseña. */
function ask({ title, text, go, secret, run }) {
  const d = $('ask'), error = el('p', { class: 'form__error', role: 'alert', hidden: true }), ok = el('button', { type: 'submit', class: 'solid' }, go);
  const form = el('form', { class: 'form', noValidate: true, onsubmit: async (e) => {
    e.preventDefault(); error.hidden = true; ok.disabled = true;
    try { await run(form.elements.clave?.value); d.close(); await draw(); } catch (x) { error.textContent = x.message; error.hidden = false; ok.disabled = false; }
  } }, el('h2', { id: 'ask-title' }, title), el('p', {}, text),
  secret && el('label', {}, 'Tu contraseña', el('input', { name: 'clave', type: 'password', autocomplete: 'current-password' })), error,
  el('div', { class: 'form__foot form__foot--split' }, el('button', { type: 'button', class: 'ghost', onclick: () => d.close() }, 'Cancelar'), ok));
  d.replaceChildren(form); d.showModal(); (form.elements.clave || ok).focus();
}

function door(note = '') {
  const error = el('p', { class: 'form__error', role: 'alert', hidden: !note }, note), go = el('button', { type: 'submit', class: 'solid' }, 'Entrar');
  const form = el('form', { class: 'form door', noValidate: true, onsubmit: async (e) => {
    e.preventDefault(); error.hidden = true; go.disabled = true;
    try { const { usuario } = await api('entrar', Object.fromEntries(new FormData(form))); welcome(usuario); } catch (x) { error.textContent = x.message; error.hidden = false; go.disabled = false; }
  } }, el('h1', {}, 'Administración'), el('p', { class: 'dim' }, 'Entra con tu cuenta del Cosmos.'),
  el('label', {}, 'Correo', el('input', { name: 'email', type: 'email', autocomplete: 'username' })), el('label', {}, 'Contraseña', el('input', { name: 'clave', type: 'password', autocomplete: 'current-password' })), error, el('div', { class: 'form__foot' }, go));
  return form;
}
function welcome(user) {
  if (user && !user.admin) { $('view').replaceChildren(el('h1', {}, 'Sin permiso'), el('p', {}, `${user.email} no administra este sitio. Para darle permiso, añade su correo a «admins» en api/config.php.`), el('p', {}, el('a', { href: 'cosmos.html' }, 'Volver al Cosmos'))); return; }
  me = user; draw();
}

/* ---------- piezas ---------- */

const badge = (t, kind = '') => el('span', { class: `badge ${kind}` }, t);
const stateOf = (u) => [u.admin && badge('Administra'), ' ', u.estado === 'activa' ? 'Activa' : badge(STATE[u.estado], u.estado === 'suspendida' ? 'badge--bad' : 'badge--wait')];
const island = (i) => [i.nombre, ' ', i.vetada ? badge('Cerrada por administración', 'badge--bad') : i.publica && badge('Pública')];
const visit = (d) => el('a', { href: `cosmos.html?isla=${encodeURIComponent(d)}`, target: '_blank', rel: 'noopener' }, 'Ver la isla');

/** Buscador, filtros y orden. Todo vive en la dirección de la página. */
function sieve(tab, f, label, selects) {
  let wait; const set = (k, v) => { history.replaceState(null, '', link(tab, '', { ...at().f, [k]: v, p: '' })); draw(); };
  return el('div', { class: 'sieve', role: 'search' },
    el('input', { id: 'search', type: 'search', value: f.b || '', placeholder: label, 'aria-label': label, maxLength: 100, oninput: (e) => { clearTimeout(wait); wait = setTimeout(set, 250, 'b', e.target.value.trim()); } }),
    selects.map(([k, name, options]) => el('select', { 'aria-label': name, onchange: (e) => set(k, e.target.value) }, Object.entries(options).map(([v, t]) => el('option', { value: v, selected: (f[k] || '') === v }, t)))));
}
function pager(tab, f, total, per, id) {
  const p = Number(f.p) || 1, last = Math.max(1, Math.ceil(total / per)); if (last === 1) return null;
  const to = (n, t) => (n < 1 || n > last ? el('span', { class: 'ghost is-off', 'aria-hidden': 'true' }, t) : el('a', { class: 'ghost', href: link(tab, id, { ...f, p: n > 1 ? n : '' }) }, t));
  return el('nav', { class: 'pager', 'aria-label': 'Páginas' }, to(p - 1, 'Anterior'), el('span', {}, `Página ${num(p)} de ${num(last)}`), to(p + 1, 'Siguiente'));
}
const table = (caption, heads, rows) => el('table', { class: 'table' }, el('caption', {}, caption), el('thead', {}, el('tr', {}, heads.map(([t, c]) => el('th', { scope: 'col', class: c }, t)))), el('tbody', {}, rows));
const cell = (label, c, ...kids) => el('td', { 'data-label': label, class: c }, ...kids);

function log(list, own) {
  if (!list.length) return el('p', { class: 'dim' }, 'Todavía no hay nada.');
  return el('ol', { class: 'log' }, list.map((a) => el('li', {},
    when(a.cuando, full), el('div', {}, el('span', {}, DONE[a.que] || a.que), a.que === 'admin-registro' || a.que === 'admin-denuncia' ? `: ${(MODE[a.detalle] || RULED[a.detalle] || a.detalle).toLowerCase()}` : a.detalle && `: «${a.detalle}»`,
      !own && a.email && [' · ', el('a', { href: link('usuarios', a.id) }, a.email)], a.autor && a.autor !== a.email && el('span', { class: 'dim' }, ` · por ${a.autor}`)))));
}

/* ---------- vistas ---------- */

const VIEW = {
  async resumen() {
    const d = await api('admin-resumen'), s = d.sitio;
    // Lo que protege .htaccess solo se puede comprobar desde fuera, pidiendo el archivo.
    const open = await fetch('api/schema.sql', { method: 'HEAD', cache: 'no-store' }).then((r) => r.ok, () => false);
    const facts = [
      [d.cuentas, d.cuentas === 1 ? 'cuenta' : 'cuentas', `${num(d.nuevas)} en los últimos 30 días`, '#usuarios'],
      [d.activas, d.activas === 1 ? 'persona ha entrado' : 'personas han entrado', 'en los últimos 30 días', '#usuarios?orden=visto'],
      [d.publicas, d.publicas === 1 ? 'isla pública' : 'islas públicas', many(d.visibles, 'recurso a la vista', 'recursos a la vista'), '#usuarios?estado=publicas'],
      [d.recursos, d.recursos === 1 ? 'recurso' : 'recursos', `${size(d.peso)} en fotos`, '#usuarios?orden=recursos']
    ];
    const mail = el('button', { type: 'button', class: 'link', onclick: async () => { mail.disabled = true; try { const { email } = await api('admin-correo', {}); toast(`Correo de prueba enviado a ${email}`); } catch (e) { toast(e.message); } mail.disabled = false; } }, 'Enviarme uno de prueba');
    const todo = [
      d.denuncias && [`${many(d.denuncias, 'denuncia', 'denuncias')} sin revisar.`, el('a', { href: '#denuncias' }, 'Revisar')],
      !s.privacidad && ['A la política de privacidad le faltan tus datos. Rellénalos en «Registro».', el('a', { href: link('registro') }, 'Rellenar')],
      d.olvidadas && [`${many(d.olvidadas, 'cuenta lleva', 'cuentas llevan')} más de una semana sin confirmar.`, el('a', { href: '#usuarios?estado=sin-confirmar' }, 'Revisar')],
      s.registro === 'abierto' && s.privacidad && ['Cualquiera puede crear una cuenta. Repasa que la política de privacidad diga lo que haces.', el('a', { href: 'privacidad.php' }, 'Verla')],
      s.codigoCorto && ['El código de invitación es corto o está vacío.', el('a', { href: '#registro' }, 'Cambiar')],
      !s.https && ['La dirección de config.php no empieza por https. Las contraseñas viajan sin cifrar.'],
      !s.dominio && ['La dirección de config.php no es la de esta página: los enlaces de los correos irán a otro sitio.'],
      !s.correoReal && ['Los correos se escriben en un archivo, no se envían. Vacía «correo_archivo» en config.php.'],
      open && ['El servidor no hace caso a api/.htaccess y deja leer archivos internos. Pide a tu hosting que lo active.'],
      !s.fotos && ['Falta la extensión GD de PHP: las fotos se guardan sin rehacer.']
    ].filter(Boolean);
    return [el('h1', {}, 'Resumen'),
      el('ul', { class: 'facts' }, facts.map(([n, t, sub, href]) => el('li', {}, el('a', { href }, el('strong', {}, num(n)), el('span', {}, t), el('small', {}, sub))))),
      el('section', {}, el('h2', {}, 'Por atender'), todo.length ? el('ul', { class: 'todo' }, todo.map((t) => el('li', {}, ...t.flatMap((x) => [x, ' '])))) : el('p', { class: 'dim' }, 'Nada pendiente.'),
        el('p', { class: 'dim' }, `Registro: ${MODE[s.registro].toLowerCase()}. PHP ${s.php}. ¿Salen los correos? `, mail)),
      el('section', {}, el('h2', {}, 'Lo último'), log(d.actividad), el('p', {}, el('a', { href: '#actividad' }, 'Ver toda la actividad')))];
  },

  async usuarios(f) {
    const d = await api(`admin-usuarios${query(f)}`);
    return [el('h1', {}, 'Usuarios'),
      sieve('usuarios', f, 'Buscar por correo o isla', [['estado', 'Estado', { '': 'Todas', activas: 'Activas', 'sin-confirmar': 'Sin confirmar', suspendidas: 'Suspendidas', publicas: 'Con isla pública' }], ['orden', 'Orden', { '': 'Más nuevas', visto: 'Última visita', recursos: 'Más recursos', peso: 'Más espacio' }]]),
      d.usuarios.length ? table(many(d.total, 'cuenta', 'cuentas'), [['Correo'], ['Isla'], ['Estado'], ['Alta'], ['Última visita'], ['Recursos', 'n'], ['Fotos', 'n']], d.usuarios.map((u) => el('tr', {},
        el('th', { scope: 'row' }, el('a', { href: link('usuarios', u.id) }, u.email)), cell('Isla', '', island(u.isla)), cell('Estado', '', stateOf(u)), cell('Alta', '', when(u.alta)), cell('Última visita', '', when(u.visto)), cell('Recursos', 'n', num(u.recursos)), cell('Fotos', 'n', u.peso ? size(u.peso) : '—'))))
        : el('p', { class: 'dim' }, f.b || f.estado ? 'Ninguna cuenta coincide.' : 'Aún no hay cuentas.'),
      pager('usuarios', f, d.total, d.porPagina)];
  },

  async contenido(f) {
    const d = await api(`admin-contenido${query(f)}`);
    return [el('h1', {}, 'Contenido'), el('p', { class: 'dim lead' }, 'Lo que está a la vista en islas públicas. Lo privado no se enseña aquí.'),
      sieve('contenido', f, 'Buscar por título, nota, enlace o isla', [['estado', 'Estado', { '': 'Todo', visibles: 'A la vista', retirados: 'Retirado' }]]),
      d.recursos.length ? el('p', { class: 'count' }, many(d.total, 'recurso', 'recursos')) : el('p', { class: 'dim' }, f.b || f.estado ? 'Nada coincide.' : 'Ninguna isla pública tiene recursos todavía.'),
      items(d.recursos), pager('contenido', f, d.total, d.porPagina)];
  },

  async denuncias(f) {
    const d = await api(`admin-denuncias${query(f)}`), done = f.estado === 'resueltas';
    return [el('h1', {}, 'Denuncias'), el('p', { class: 'dim lead' }, 'Avisos de quien visita islas públicas. Al resolverlos, quien dejó su correo recibe la decisión. Se borran 180 días después.'),
      el('div', { class: 'chips' }, [['', 'Sin revisar'], ['resueltas', 'Resueltas']].map(([v, t]) => el('a', { class: 'chip', href: link('denuncias', '', { estado: v }), 'aria-current': (f.estado || '') === v ? 'true' : null }, t))),
      d.denuncias.length ? el('p', { class: 'count' }, many(d.total, 'denuncia', 'denuncias')) : el('p', { class: 'dim' }, done ? 'Todavía no has resuelto ninguna.' : 'Nada pendiente.'),
      el('ul', { class: 'items' }, d.denuncias.map((n) => claim(n, done))), pager('denuncias', f, d.total, d.porPagina)];
  },

  async registro() {
    const d = await api('admin-registro'), error = el('p', { class: 'form__error', role: 'alert', hidden: true }), save = el('button', { type: 'submit', class: 'solid' }, 'Guardar');
    const code = el('input', { name: 'codigo', type: 'text', value: d.codigo, maxLength: 100, autocomplete: 'off', spellcheck: false, autocapitalize: 'none' });
    const row = el('div', { class: 'code' }, el('label', {}, 'Código de invitación', code), el('button', { type: 'button', class: 'ghost', onclick: () => { code.value = fresh(); code.focus(); } }, 'Crear otro'));
    const owner = el('input', { name: 'titular', type: 'text', value: d.titular, maxLength: 120, autocomplete: 'off' }), mail = el('input', { name: 'contacto', type: 'text', inputMode: 'email', value: d.contacto, maxLength: 190, autocomplete: 'off', autocapitalize: 'none', spellcheck: false });
    const legal = el('div', { class: 'who' }, el('label', {}, 'Quién responde de los datos', owner), el('label', {}, 'Correo de contacto', mail), el('small', {}, 'Salen en la ', el('a', { href: 'privacidad.php' }, 'política de privacidad'), '. Puede ser tu nombre o el de tu empresa.'));
    const show = (mode) => { row.hidden = mode !== 'invitacion'; legal.hidden = mode !== 'abierto'; };
    const say = { invitacion: 'Solo quien tenga el código.', abierto: 'Cualquiera con un correo, que tendrá que confirmar.', cerrado: 'Nadie nuevo. Las cuentas que ya existen siguen entrando.' };
    const form = el('form', { class: 'form settings', noValidate: true, onsubmit: async (e) => {
      e.preventDefault(); error.hidden = true; save.disabled = true;
      try { await api('admin-registro', { modo: form.elements.modo.value, codigo: code.value.trim(), titular: owner.value.trim(), contacto: mail.value.trim() }); toast('Registro guardado'); await draw(); } catch (x) { error.textContent = x.message; error.hidden = false; save.disabled = false; }
    } }, el('fieldset', {}, el('legend', {}, 'Quién puede crear una cuenta'), Object.entries(MODE).map(([k, t]) => el('label', { class: 'choice' }, el('input', { type: 'radio', name: 'modo', value: k, checked: d.modo === k, onchange: () => show(k) }), el('span', {}, el('b', {}, t), el('small', {}, say[k]))))), row, legal, error, el('div', {}, save));
    show(d.modo);
    return [el('h1', {}, 'Registro'), form, el('p', { class: 'dim lead' }, 'Cambiar el código no afecta a quien ya tiene cuenta.')];
  },

  async actividad(f) {
    const d = await api(`admin-actividad${query(f)}`);
    return [el('h1', {}, 'Actividad'), el('p', { class: 'dim lead' }, 'Se guarda 180 días, sin direcciones IP. Al borrar una cuenta, sus líneas se quedan sin nombre.'),
      el('div', { class: 'chips' }, [['', 'Todo'], ['admin', 'Solo administración']].map(([v, t]) => el('a', { class: 'chip', href: link('actividad', '', { de: v }), 'aria-current': (f.de || '') === v ? 'true' : null }, t))),
      log(d.actividad), pager('actividad', f, d.total, d.porPagina)];
  }
};

/** Sin letras que se confundan al dictarlo. 12 de 31 signos: no se acierta probando. */
function fresh() { const abc = 'abcdefghjkmnpqrstuvwxyz23456789', out = []; while (out.length < 12) { const [b] = crypto.getRandomValues(new Uint8Array(1)); if (b < 248) out.push(abc[b % 31]); } return out.join('').replace(/(.{4})(?=.)/g, '$1-'); }

const items = (list, own) => el('ul', { class: 'items' }, list.map((r) => {
  const flip = el('button', { type: 'button', class: 'ghost', onclick: () => act('admin-recurso', { id: r.id, retirado: !r.retirado }, r.retirado ? 'Vuelve a estar a la vista' : 'Retirado de la isla pública', flip) }, r.retirado ? 'Reponer' : 'Retirar');
  return el('li', { class: r.retirado ? 'is-off' : '' }, el('div', { class: 'thumb' }, r.imagen && el('img', { loading: 'lazy', alt: '', src: `api/index.php?r=imagen&id=${r.imagen}` })),
    el('div', { class: 'item' }, el('h3', {}, r.titulo, ' ', r.retirado && badge('Retirado', 'badge--bad')), r.nota && el('p', { class: 'note' }, r.nota), /^https?:\/\//i.test(r.enlace) && el('a', { class: 'url', href: r.enlace, target: '_blank', rel: 'noopener noreferrer nofollow' }, r.enlace),
      el('p', { class: 'dim' }, !own && [el('a', { href: link('usuarios', r.usuario) }, r.isla), ' · '], r.grupo && `${r.grupo} · `, when(r.creado))), flip);
}));

function claim(n, done) {
  const r = n.recurso, gone = r ? !r.visible : !n.publica;
  const rule = (decision, title, text, label) => el('button', { type: 'button', class: 'ghost', onclick: () => ask({ title, text: `${text}${n.email ? ` Se lo diremos a ${n.email}.` : ''}`, go: label, run: async () => {
    const x = await api('admin-denuncia', { id: n.id, decision }); toast(`${x.resueltas === 1 ? 'Denuncia resuelta' : `${num(x.resueltas)} denuncias resueltas`}${x.sinCorreo ? ', pero no ha salido el correo' : ''}`);
  } }) }, label);
  return el('li', { class: 'claim' }, el('div', { class: 'thumb' }, r?.imagen && el('img', { loading: 'lazy', alt: '', src: `api/index.php?r=imagen&id=${r.imagen}` })),
    el('div', { class: 'item' }, el('h3', {}, WHY[n.motivo] || n.motivo, ' ', done && badge(RULED[n.decision] || n.decision)), n.detalle && el('p', { class: 'said' }, `«${n.detalle}»`),
      el('p', {}, r ? `Sobre «${r.titulo}», en ` : 'Sobre toda la isla ', el('a', { href: link('usuarios', n.usuario) }, n.isla), n.publica && [' · ', visit(n.direccion)]),
      r?.nota && el('p', { class: 'note' }, r.nota), r && /^https?:\/\//i.test(r.enlace) && el('a', { class: 'url', href: r.enlace, target: '_blank', rel: 'noopener noreferrer nofollow' }, r.enlace),
      !done && gone && el('p', { class: 'dim' }, r ? 'Ese recurso ya no está a la vista.' : 'Esa isla ya no es pública.'),
      el('p', { class: 'dim' }, when(n.cuando, full), ` · ${n.email || 'sin correo'}`),
      !done && el('div', { class: 'actions' }, gone && rule('hecho', '¿Cerrar la denuncia?', 'Ya no está a la vista, así que no hay nada que retirar.', 'Cerrar denuncia'),
        !gone && r && rule('retirar', '¿Retirar el recurso?', 'Deja de verse en la isla pública. Su dueño lo conserva y verá que lo has retirado.', 'Retirar recurso'),
        n.publica && !n.admin && rule('vetar', '¿Cerrar la isla a las visitas?', 'Su enlace dejará de funcionar y no podrá publicarla hasta que lo permitas. Su dueño la sigue usando en privado.', 'Cerrar isla'),
        !gone && rule('descartar', '¿Descartar la denuncia?', 'El contenido se queda como está.', 'Descartar'))));
}

async function person(id) {
  const f = at().f, [{ usuario: u, actividad }, c] = await Promise.all([api(`admin-usuario&id=${id}`), api(`admin-contenido&id=${id}${query({ p: f.p })}`)]);
  const go = (accion, done, title, text, label, secret) => el('button', { type: 'button', class: 'ghost', onclick: () => ask({ title, text, go: label, secret, run: async (clave) => { await api('admin-cuenta', { id: u.id, accion, clave }); if (accion === 'borrar') location.replace('#usuarios'); toast(done); } }) }, label);
  const now = (accion, done, label) => { const b = el('button', { type: 'button', class: 'ghost', onclick: () => act('admin-cuenta', { id: u.id, accion }, done, b) }, label); return b; };
  const row = (t, ...v) => el('div', {}, el('dt', {}, t), el('dd', {}, ...v));
  return [el('p', {}, el('a', { href: '#usuarios' }, '← Usuarios')), el('h1', { class: 'mail' }, u.email),
    el('dl', { class: 'sheet-data' }, row('Estado', stateOf(u)), row('Isla', island(u.isla), ' ', u.isla.publica && u.estado !== 'suspendida' && visit(u.isla.direccion)), row('Alta', when(u.alta)), row('Última visita', when(u.visto, full)),
      row('Recursos', `${num(u.recursos)}${u.ocultos ? `, ${many(u.ocultos, 'marcado', 'marcados')} «Solo para mí»` : ''}${u.retirados ? `, ${many(u.retirados, 'retirado', 'retirados')}` : ''}`), row('Fotos', u.peso ? size(u.peso) : 'Ninguna'), row('Sesiones abiertas', num(u.sesiones))),
    el('div', { class: 'actions' },
      !u.admin && u.estado === 'sin-confirmar' && [now('reenviar', 'Enlace enviado', 'Reenviar confirmación'), go('confirmar', 'Correo confirmado', '¿Confirmar el correo a mano?', `Hazlo solo si sabes que ${u.email} es de quien creó la cuenta. Podrá entrar con la contraseña que eligió.`, 'Confirmar a mano')],
      u.sesiones > 0 && now('sesiones', 'Sesiones cerradas', 'Cerrar sus sesiones'),
      !u.admin && (u.isla.vetada ? now('permitir', 'Ya puede publicarla', 'Permitir que la publique') : u.isla.publica && go('vetar', 'Isla cerrada', '¿Cerrar la isla a las visitas?', 'Su enlace dejará de funcionar y no podrá publicarla hasta que lo permitas. Su dueño la sigue usando en privado.', 'Cerrar a las visitas')),
      !u.admin && (u.estado === 'suspendida' ? now('reactivar', 'Cuenta reactivada', 'Reactivar cuenta') : go('suspender', 'Cuenta suspendida', '¿Suspender la cuenta?', 'Se cierran sus sesiones, no podrá entrar y su isla deja de verse. No se borra nada.', 'Suspender cuenta')),
      !u.admin && go('borrar', 'Cuenta borrada', '¿Borrar la cuenta?', `Se borran ${u.email}, su isla y ${many(u.recursos, 'recurso', 'recursos')}. No se puede deshacer.`, 'Borrar cuenta', true)),
    u.admin && el('p', { class: 'dim' }, 'Las cuentas de administración solo se cambian en api/config.php.'),
    el('section', {}, el('h2', {}, 'A la vista en su isla'), c.recursos.length ? items(c.recursos, true) : el('p', { class: 'dim' }, u.isla.publica ? 'No enseña ningún recurso.' : 'Su isla es privada.'), pager('usuarios', f, c.total, c.porPagina, id)),
    el('section', {}, el('h2', {}, 'Su actividad'), log(actividad, true))];
}

/* ---------- arranque ---------- */

addEventListener('hashchange', () => { if (me) draw(true); });
api('yo').then((d) => welcome(d.usuario), (e) => $('view').replaceChildren(el('h1', {}, 'Administración'), el('p', { role: 'alert' }, e.code === 'red' ? 'Aquí no responde la API. El panel necesita el hosting con PHP.' : e.message)));

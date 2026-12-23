/**
 * Cosmos — las láminas.
 * Cada recurso es una lámina colgada en un arco por detrás de la isla,
 * siempre de cara a quien mira. Una sola malla instanciada por grupo.
 */
import * as THREE from '../public/vendor/three/three.module.min.js';
import { rng, shared } from './kit.js';

const RADIUS = 21;
const RATIO = 1.6;

const images = new Map();
function loadImage(src) {
  if (!images.has(src)) {
    const p = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
    p.catch(() => images.delete(src));
    images.set(src, p);
  }
  return images.get(src);
}

/** Tintas de las láminas: cielo alto, cielo bajo, piedra al sol, piedra en sombra. Una por grupo. */
const INKS = [
  ['#3a2f7d', '#9a86cf', '#ffd9b8', '#c98aa6'], ['#b8405f', '#f59a83', '#ffe6b0', '#d9607a'], ['#17607a', '#58b7b4', '#fdeebf', '#3b8a96'],
  ['#8a3d77', '#e88aa6', '#ffd3c4', '#b05688'], ['#20407f', '#6f9bdc', '#f6dcd8', '#6f7fc0'], ['#2f6b5c', '#a3c96a', '#f4f0c0', '#5f9a72'],
  ['#a24a34', '#f3a85f', '#fff0c8', '#cf7550'], ['#4b3a93', '#c7a4ea', '#ffe7ef', '#8f74cc'], ['#22314f', '#7d8fb0', '#f7d6b4', '#75789f']
];
const inkOf = (name) => { let n = 0; for (const c of String(name)) n = (n * 33 + c.charCodeAt(0)) >>> 0; return INKS[n % INKS.length]; };

/** Dibuja la lámina de un recurso sin imagen: su título sobre un paisaje mínimo. */
export function drawCard(ctx, item, x, y, w, h) {
  const r = rng(item.uid), u = w / 480, [high, low, lit, dim] = item.ink != null ? INKS[item.ink % INKS.length] : inkOf(item.group);
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); ctx.translate(x, y);
  const g = ctx.createLinearGradient(0, 0, 0, h); g.addColorStop(0, high); g.addColorStop(0.55, high); g.addColorStop(1, low);
  ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  // paisaje bajo: luna saliendo y una de cuatro arquitecturas
  const mx = (0.12 + r() * 0.76) * w, mr = (30 + r() * 24) * u;
  ctx.globalAlpha = 0.9; ctx.fillStyle = '#fff3d6'; ctx.beginPath(); ctx.arc(mx, h * 0.84, mr, 0, 7); ctx.fill(); ctx.globalAlpha = 1;
  const arch = (cx, aw, ah) => { ctx.fillStyle = high; ctx.beginPath(); ctx.arc(cx, h - ah + aw / 2, aw / 2, Math.PI, 0); ctx.lineTo(cx + aw / 2, h); ctx.lineTo(cx - aw / 2, h); ctx.fill(); };
  const block = (bx, bw, bh) => { ctx.fillStyle = lit; ctx.fillRect(bx, h - bh, bw * 0.64, bh); ctx.fillStyle = dim; ctx.fillRect(bx + bw * 0.64, h - bh, bw * 0.36, bh); };
  const kind = Math.floor(r() * 4), left = r() > 0.5, bx = (k) => (left ? k : w - k);
  if (kind === 0) for (let i = 0; i < 7; i++) { const bw = 34 * u; block(left ? i * bw : w - (i + 1) * bw, bw, (22 + (6 - i) * 13) * u); }
  if (kind === 1) { const n = 5, bw = w / n, bh = 74 * u; ctx.fillStyle = lit; ctx.fillRect(0, h - bh, w, bh); ctx.fillStyle = dim; ctx.fillRect(0, h - bh + 9 * u, w, 5 * u); for (let i = 0; i < n; i++) arch((i + 0.5) * bw, bw * 0.58, 52 * u); }
  if (kind === 2) for (let i = 0; i < 3; i++) { const bw = (62 - i * 8) * u, bh = (104 - i * 26) * u, px = bx((20 + i * 74) * u) - (left ? 0 : bw); block(px, bw, bh); arch(px + bw * 0.32, bw * 0.28, bh * 0.5); }
  if (kind === 3) { const cx = bx(120 * u), R = 84 * u; ctx.lineWidth = 17 * u; ctx.strokeStyle = lit; ctx.beginPath(); ctx.arc(cx, h, R, Math.PI, 0); ctx.stroke(); ctx.strokeStyle = dim; ctx.lineWidth = 11 * u; ctx.beginPath(); ctx.arc(cx, h, R * 0.62, Math.PI, 0); ctx.stroke(); }
  // título arriba, hasta tres líneas
  ctx.fillStyle = '#fffaf0'; ctx.textBaseline = 'alphabetic';
  let size = 50 * u, lines;
  for (; size > 27 * u; size -= 3 * u) { ctx.font = `600 ${size}px Raleway, sans-serif`; lines = wrap(ctx, item.title, w * 0.87); if (lines.length <= 3) break; }
  lines.slice(0, 4).forEach((l, i) => ctx.fillText(l, 30 * u, 30 * u + size * 0.82 + i * size * 1.14));
  ctx.restore();
}

function wrap(ctx, str, max) {
  const out = []; let line = '';
  for (const word of String(str).split(/\s+/)) { const t = line ? `${line} ${word}` : word; if (ctx.measureText(t).width > max && line) { out.push(line); line = word; } else line = t; }
  if (line) out.push(line); return out;
}

const cover = (ctx, img, sx, sy, sw, sh, x, y, w, h) => {
  const k = Math.min(sw / w, sh / h), cw = w * k, ch = h * k;
  ctx.drawImage(img, sx + (sw - cw) / 2, sy + (sh - ch) / 2, cw, ch, x, y, w, h);
};

/** Pinta en un lienzo la miniatura de cualquier recurso. */
export async function paintThumb(ctx, item, x, y, w, h) {
  drawCard(ctx, item, x, y, w, h);
  try {
    if (item.image) { const i = await loadImage(item.image); cover(ctx, i, 0, 0, i.width, i.height, x, y, w, h); return true; }
    if (item.cell) { const i = await loadImage(item.cell.src), cw = i.width / item.cell.cols, ch = i.height / item.cell.rows; cover(ctx, i, item.cell.col * cw, item.cell.row * ch, cw, ch, x, y, w, h); return true; }
  } catch { /* se queda la lámina dibujada */ }
  return false;
}

export class Sheets {
  constructor(maxAnisotropy = 4) {
    this.group = new THREE.Group(); this.items = []; this.mesh = null; this.locked = true; this.appear = 0; this.goal = 0; this.aniso = maxAnisotropy; this.token = 0;
  }

  clear() {
    this.token++;
    if (this.mesh) { this.group.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.material.uniforms.uMap.value?.dispose(); this.mesh.material.dispose(); this.mesh.dispose(); }
    this.mesh = null; this.items = []; this.hover = -1; this.selected = -1; this.appear = 0; this.goal = 0;
  }

  /** aspect: proporción de la pantalla, para no salirse por los lados en vertical. */
  show(items, palette, theta, aspect) {
    this.clear();
    if (!items.length) return;
    this.items = items; const n = items.length;
    const narrow = aspect < 0.9;
    let rows = narrow ? Math.ceil(n / (n <= 6 ? 2 : 3)) : n <= 7 ? 1 : n <= 16 ? 2 : n <= 36 ? 3 : n <= 80 ? 4 : 5;
    if (narrow) rows = Math.min(rows, 6);
    const cols = Math.ceil(n / rows);
    let w = narrow ? (n <= 6 ? 8 : 5.6) : [0, 6.8, 6.2, 5.5, 4.6, 3.9][rows] ?? 3.6;
    if (narrow && rows > 4) w = 5;
    const h = w / RATIO, gx = w * 0.12, gy = h * 0.16;
    const step = (w + gx) / RADIUS;
    this.span = step * cols;
    this.locked = this.span < (narrow ? 1.0 : 2.5);
    const spread = !this.locked && this.span > 4.6 ? (Math.PI * 2) / cols : step;
    this.top = rows * (h + gy);

    const geo = new THREE.PlaneGeometry(1, 1);
    const cell = new Float32Array(n * 4), order = new Float32Array(n), state = new Float32Array(n * 2);
    const mat = this.material(palette);
    mat.uniforms.uSize.value.set(w, h);
    const mesh = new THREE.InstancedMesh(geo, mat, n);
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(w, h, 1), p = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
    this.angles = [];
    for (let i = 0; i < n; i++) {
      const row = Math.floor(i / cols), inRow = row === rows - 1 ? n - cols * (rows - 1) : cols, c = i % cols;
      const a = ((inRow - 1) / 2 - c) * spread;
      p.set(-Math.sin(a) * RADIUS, (rows - 1 - row) * (h + gy) + h / 2, -Math.cos(a) * RADIUS);
      m.compose(p, q.setFromAxisAngle(UP, a), s); mesh.setMatrixAt(i, m);
      order[i] = (Math.abs(a) * 0.55 + (rows - 1 - row) * 0.13); this.angles.push(a);
    }
    const maxOrder = Math.max(...order, 0.001); for (let i = 0; i < n; i++) order[i] /= maxOrder;
    geo.setAttribute('aCell', new THREE.InstancedBufferAttribute(cell, 4));
    geo.setAttribute('aOrder', new THREE.InstancedBufferAttribute(order, 1));
    geo.setAttribute('aState', new THREE.InstancedBufferAttribute(state, 2));
    mesh.renderOrder = 1; mesh.frustumCulled = false;
    this.mesh = mesh; this.group.add(mesh); this.group.rotation.y = theta; this.goal = 1;
    this.texture(items, cell, geo, mat, this.token);
  }

  async texture(items, cell, geo, mat, token) {
    const src = items[0].cell?.src;
    const put = (i, col, row, cols, rows) => cell.set([col / cols, 1 - (row + 1) / rows, 1 / cols, 1 / rows], i * 4);
    const finish = (tex) => { tex.anisotropy = this.aniso; tex.minFilter = THREE.LinearMipmapLinearFilter; mat.uniforms.uMap.value = tex; mat.uniforms.uReady.value = 1; geo.attributes.aCell.needsUpdate = true; };
    if (src && items.every((it) => it.cell?.src === src && !it.image)) {
      try {
        const img = await loadImage(src); if (token !== this.token) return;
        items.forEach((it, i) => put(i, it.cell.col, it.cell.row, it.cell.cols, it.cell.rows));
        const tex = new THREE.Texture(img); tex.needsUpdate = true; finish(tex); return;
      } catch { if (token !== this.token) return; }
    }
    const n = items.length, cols = Math.ceil(Math.sqrt(n)), rows = Math.ceil(n / cols), cw = Math.min(480, Math.floor(4096 / cols)), ch = Math.round(cw / RATIO);
    const cv = document.createElement('canvas'); cv.width = cw * cols; cv.height = ch * rows;
    const ctx = cv.getContext('2d'); const tex = new THREE.CanvasTexture(cv);
    const jobs = items.map((it, i) => { const c = i % cols, r = Math.floor(i / cols); put(i, c, r, cols, rows); return paintThumb(ctx, it, c * cw, r * ch, cw, ch); });
    finish(tex);
    if ((await Promise.all(jobs)).some(Boolean) && token === this.token) tex.needsUpdate = true;
  }

  material(palette) {
    return new THREE.ShaderMaterial({
      depthTest: false, depthWrite: false, alphaToCoverage: true,
      uniforms: { uMap: { value: null }, uReady: { value: 0 }, uAppear: { value: 0 }, uCam: { value: new THREE.Vector3() }, uSize: { value: new THREE.Vector2(1, 1) }, uPaper: { value: new THREE.Color(palette[1]) }, uDimmed: { value: 0 }, uTime: shared.uTime, uFloat: { value: 1 } },
      vertexShader: /* glsl */`
        attribute vec4 aCell; attribute float aOrder; attribute vec2 aState;
        uniform float uAppear, uTime, uFloat; uniform vec3 uCam; uniform vec2 uSize;
        varying vec2 vUv, vP; varying vec4 vCell; varying vec2 vState;
        void main(){
          vUv = uv; vCell = aCell; vState = aState;
          mat4 im = modelMatrix * instanceMatrix;
          vec3 n = normalize(im[2].xyz);
          float facing = smoothstep(.02, .3, dot(n, uCam));
          float t = clamp(uAppear * 1.7 - aOrder * .7, 0., 1.); t = 1. - pow(1. - t, 3.);
          float k = facing * t * (1. + aState.x * .1 + aState.y * .12);
          vec4 w = im * vec4(position * k, 1.);
          w.y += (1. - t) * -5. + sin(uTime * .7 + aOrder * 9. + im[3].x) * .07 * uFloat;
          vP = (uv - .5) * uSize;
          gl_Position = projectionMatrix * viewMatrix * w;
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D uMap; uniform float uReady, uDimmed; uniform vec2 uSize; uniform vec3 uPaper;
        varying vec2 vUv, vP; varying vec4 vCell; varying vec2 vState;
        void main(){
          float r = .16; vec2 q = abs(vP) - uSize * .5 + r;
          float d = length(max(q, 0.)) + min(max(q.x, q.y), 0.) - r;
          float aa = fwidth(d);
          float a = 1. - smoothstep(-aa, 0., d);
          float edge = smoothstep(-.09 - aa, -.09, d);
          vec2 uv = vCell.xy + clamp(vUv, .004, .996) * vCell.zw;
          vec3 c = mix(uPaper, texture2D(uMap, uv).rgb, uReady);
          c = mix(c, uPaper, uDimmed * (1. - max(vState.x, vState.y)) * .55);
          c = mix(c, vState.y > .5 ? vec3(1., .494, .404) : vec3(1., .973, .925), edge);
          if (a < .02) discard;
          gl_FragColor = vec4(c, a);
        }`
    });
  }

  setState(hover, selected) {
    if (!this.mesh) return; this.hover = hover; this.selected = selected;
  }

  /** Ángulo en el que cuelga la lámina i, en el mundo. */
  angleOf(i) { return this.group.rotation.y + (this.angles?.[i] ?? 0); }

  update(dt, theta, camDir, still) {
    if (!this.mesh) return;
    if (this.locked) this.group.rotation.y = theta;
    const u = this.mesh.material.uniforms;
    this.appear = still ? 1 : Math.min(1, this.appear + dt / 1.3);
    u.uAppear.value = this.appear; u.uCam.value.copy(camDir); u.uFloat.value = still ? 0 : 1;
    u.uDimmed.value += ((this.selected >= 0 ? 1 : 0) - u.uDimmed.value) * Math.min(1, dt * 6);
    const st = this.mesh.geometry.attributes.aState, k = Math.min(1, dt * 12); let dirty = false;
    for (let i = 0; i < this.items.length; i++) {
      const gx = i === this.hover ? 1 : 0, gy = i === this.selected ? 1 : 0, x = st.array[i * 2], y = st.array[i * 2 + 1];
      if (Math.abs(gx - x) + Math.abs(gy - y) > 0.002) { st.array[i * 2] = x + (gx - x) * k; st.array[i * 2 + 1] = y + (gy - y) * k; dirty = true; }
    }
    if (dirty) st.needsUpdate = true;
  }

  pick(ray, camDir) {
    if (!this.mesh || this.appear < 0.5) return -1;
    this.group.updateMatrixWorld();
    const n = new THREE.Vector3();
    for (const hit of ray.intersectObject(this.mesh)) {
      const a = this.angles[hit.instanceId] + this.group.rotation.y;
      if (n.set(Math.sin(a), 0, Math.cos(a)).dot(camDir) > 0.12) return hit.instanceId;
    }
    return -1;
  }
}

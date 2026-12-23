/**
 * Cosmos — kit de construcción.
 * Un material plano de tres tonos (cara superior, cara al sol, cara en sombra)
 * y las piezas de arquitectura con las que se levanta cada isla.
 */
import * as THREE from '../public/vendor/three/three.module.min.js';

export const SUN = new THREE.Vector3(-0.55, 1.05, 0.6).normalize();

/** Uniformes compartidos por todos los materiales: el cielo es uno solo. */
export const shared = {
  uSkyTop: { value: new THREE.Color('#2b2357') },
  uSkyMid: { value: new THREE.Color('#6f6aa8') },
  uSkyBot: { value: new THREE.Color('#8fbdbb') },
  uRes: { value: new THREE.Vector2(1, 1) },
  uTime: { value: 0 }
};

export const SKY_GLSL = /* glsl */`
  uniform vec3 uSkyTop, uSkyMid, uSkyBot;
  uniform vec2 uRes;
  float hash21(vec2 p){ p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  vec3 skyColor(){
    float y = gl_FragCoord.y / uRes.y;
    vec3 c = y < .5 ? mix(uSkyBot, uSkyMid, smoothstep(0., .52, y)) : mix(uSkyMid, uSkyTop, smoothstep(.48, 1., y));
    return c + (hash21(gl_FragCoord.xy) - .5) / 160.;
  }
`;

/** Material de piedra: tonos fijos por orientación, sombra tintada y base que se disuelve en el cielo. */
export function stoneMaterial(tones = {}) {
  const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.lights]);
  Object.assign(uniforms, shared, {
    uTop: { value: new THREE.Color(tones.top || '#ffffff') },
    uLit: { value: new THREE.Color(tones.lit || '#f2cfc4') },
    uDim: { value: new THREE.Color(tones.dim || '#9c86b4') },
    uShade: { value: new THREE.Color(tones.shade || '#7f7fb8') },
    uSun: { value: SUN },
    uAway: { value: 0 },
    uFade: { value: new THREE.Vector2(tones.fadeFrom ?? -1.2, tones.fadeTo ?? -11.5) }
  });
  return new THREE.ShaderMaterial({
    uniforms,
    lights: true,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */`
      #include <common>
      #include <shadowmap_pars_vertex>
      attribute vec3 tint;
      attribute float glow;
      varying vec3 vTint, vN, vLocal;
      varying float vGlow;
      void main(){
        #include <beginnormal_vertex>
        #include <defaultnormal_vertex>
        #include <begin_vertex>
        mat4 world = modelMatrix;
        #ifdef USE_INSTANCING
          world = modelMatrix * instanceMatrix;
        #endif
        vec4 worldPosition = world * vec4(transformed, 1.);
        #include <shadowmap_vertex>
        vN = normalize(mat3(world) * normal);
        vLocal = position;
        vTint = tint; vGlow = glow;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }`,
    fragmentShader: /* glsl */`
      #include <common>
      #include <packing>
      #include <lights_pars_begin>
      #include <shadowmap_pars_fragment>
      #include <shadowmask_pars_fragment>
      ${SKY_GLSL}
      uniform vec3 uTop, uLit, uDim, uShade, uSun;
      uniform float uAway;
      uniform vec2 uFade;
      varying vec3 vTint, vN, vLocal;
      varying float vGlow;

      /* Pequeñas muescas de sillar, sueltas, como dibujadas a mano */
      float notch(vec2 uv){
        vec2 g = uv / vec2(1.15, .62);
        vec2 id = floor(g), f = fract(g) * vec2(1.15, .62);
        float h = hash21(id + 7.3);
        if (h > .13) return 0.;
        float w = .02 + fwidth(uv.y) * .5;
        float len = .28 + h * 2.2;
        float a = smoothstep(w, 0., abs(f.y - .3)) * step(.12, f.x) * step(f.x, .12 + len);
        float b = h < .05 ? smoothstep(w, 0., abs(f.x - .12)) * step(.3, f.y) * step(f.y, .46) : 0.;
        return max(a, b);
      }

      void main(){
        vec3 n = normalize(vN);
        float top = smoothstep(.3, .85, n.y);
        float lit = smoothstep(-.45, .6, dot(n, uSun));
        vec3 tone = mix(mix(uDim, uLit, lit), uTop, top);
        if (n.y < -.5) tone = uDim * .72;
        float shadow = mix(1., getShadowMask(), max(top, lit));
        tone = mix(tone * uShade, tone, shadow);
        vec3 col = vTint * tone;
        col = mix(col, vTint, (1. - top) * lit * shadow * .3);
        /* las paredes se cargan de color hacia abajo */
        col *= mix(vec3(1.), mix(uDim, vec3(1.), .55), (1. - top) * smoothstep(5., -2., vLocal.y) * .4);
        if (abs(n.y) < .3 && vGlow < .5) {
          vec2 uv = vec2(abs(n.x) > abs(n.z) ? vLocal.z : vLocal.x, vLocal.y);
          col *= 1. - .17 * notch(uv);
        }
        col = mix(col, vTint, vGlow);
        vec3 sky = skyColor();
        col = mix(col, sky, smoothstep(uFade.x, uFade.y, vLocal.y));
        col = mix(col, sky, uAway);
        gl_FragColor = vec4(col, 1.);
      }`
  });
}

/* ---------- utilidades ---------- */

export function rng(seed) {
  let s = typeof seed === 'number' ? seed : [...String(seed)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) | 0, 7);
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function archPath(shape, cx, halfW, spring, clockwise = true) {
  // hueco con jambas rectas y medio punto, recorrido de izquierda a derecha
  shape.lineTo(cx - halfW, 0);
  shape.lineTo(cx - halfW, spring);
  shape.absarc(cx, spring, halfW, Math.PI, 0, clockwise);
  shape.lineTo(cx + halfW, 0);
}

const M = new THREE.Matrix4();
const N3 = new THREE.Matrix3();
const V = new THREE.Vector3();
const C = new THREE.Color();

/**
 * Acumula piezas y las funde en una única geometría por isla.
 * Convención: x a la derecha, z hacia quien mira, y = 0 en el suelo.
 */
export class Kit {
  constructor() {
    this.p = []; this.n = []; this.t = []; this.g = [];
    this.stack = [new THREE.Matrix4()];
  }

  /** Coloca un grupo de piezas en un sistema de coordenadas propio. */
  at(x, y, z, ry, fn) {
    const m = new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z);
    this.stack.push(this.stack.at(-1).clone().multiply(m));
    fn(this);
    this.stack.pop();
    return this;
  }

  add(geo, color, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s = 1, glow = 0, smooth = false } = {}) {
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (!smooth) g.computeVertexNormals();
    M.compose(V.set(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ')),
      Array.isArray(s) ? new THREE.Vector3(...s) : new THREE.Vector3(s, s, s));
    M.premultiply(this.stack.at(-1));
    N3.getNormalMatrix(M);
    C.set(color);
    const pos = g.attributes.position, nor = g.attributes.normal;
    for (let i = 0; i < pos.count; i++) {
      V.fromBufferAttribute(pos, i).applyMatrix4(M); this.p.push(V.x, V.y, V.z);
      V.fromBufferAttribute(nor, i).applyMatrix3(N3).normalize(); this.n.push(V.x, V.y, V.z);
      this.t.push(C.r, C.g, C.b); this.g.push(glow);
    }
    return this;
  }

  build() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    geo.setAttribute('tint', new THREE.Float32BufferAttribute(this.t, 3));
    geo.setAttribute('glow', new THREE.Float32BufferAttribute(this.g, 1));
    return geo;
  }

  /* ---------- piezas ---------- */

  box(x, y, z, w, h, d, color, o = {}) {
    return this.add(new THREE.BoxGeometry(w, h, d), color, { x, y: y + h / 2, z, ...o });
  }

  /** Muro centrado en (x,z) con n arcos pasantes. ry = 0 mira a +z. */
  arches(x, y, z, w, h, t, color, { n = 1, aw = 1, ah = 1.4, ry = 0 } = {}) {
    const sh = new THREE.Shape();
    const step = w / n;
    sh.moveTo(-w / 2, 0);
    for (let i = 0; i < n; i++) archPath(sh, -w / 2 + step * (i + 0.5), aw / 2, ah - aw / 2);
    sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h); sh.lineTo(-w / 2, h); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: t, bevelEnabled: false, curveSegments: 9 });
    geo.translate(0, 0, -t / 2);
    return this.add(geo, color, { x, y, z, ry });
  }

  /** Puerta o ventana ciega: un arco oscuro (o encendido) apoyado en la pared. */
  opening(x, y, z, w, h, color, { ry = 0, glow = 0 } = {}) {
    const sh = new THREE.Shape();
    sh.moveTo(-w / 2, 0); sh.lineTo(w / 2, 0); sh.lineTo(w / 2, h - w / 2);
    sh.absarc(0, h - w / 2, w / 2, 0, Math.PI, false); sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: false, curveSegments: 9 });
    return this.add(geo, color, { x, y, z, ry, glow });
  }

  /** Pretil: borde bajo alrededor de una azotea. */
  parapet(x, y, z, w, d, color, { h = 0.35, t = 0.28 } = {}) {
    this.box(x, y, z + d / 2 - t / 2, w, h, t, color);
    this.box(x, y, z - d / 2 + t / 2, w, h, t, color);
    this.box(x + w / 2 - t / 2, y, z, t, h, d - t * 2, color);
    return this.box(x - w / 2 + t / 2, y, z, t, h, d - t * 2, color);
  }

  crenels(x, y, z, w, d, color, { s = 0.42, h = 0.45, gap = 0.95 } = {}) {
    const nx = Math.max(2, Math.round(w / gap)), nz = Math.max(2, Math.round(d / gap));
    for (let i = 0; i < nx; i++) {
      const px = x - w / 2 + s / 2 + (w - s) * i / (nx - 1);
      this.box(px, y, z + d / 2 - 0.14, s, h, 0.28, color); this.box(px, y, z - d / 2 + 0.14, s, h, 0.28, color);
    }
    for (let i = 1; i < nz - 1; i++) {
      const pz = z - d / 2 + s / 2 + (d - s) * i / (nz - 1);
      this.box(x + w / 2 - 0.14, y, pz, 0.28, h, s, color); this.box(x - w / 2 + 0.14, y, pz, 0.28, h, s, color);
    }
    return this;
  }

  /** Escalera que sube desde z = 0 hacia -z (antes de girar). */
  stairs(x, y, z, w, steps, rise, run, color, { ry = 0, solid = true, side = null } = {}) {
    return this.at(x, y, z, ry, () => {
      for (let i = 0; i < steps; i++) {
        const h = rise * (i + 1);
        this.box(0, solid ? 0 : h - rise * 1.6, -run * (i + 0.5), w, solid ? h : rise * 1.6, run, color);
      }
      if (side) {
        for (const sx of [-1, 1]) {
          const sh = new THREE.Shape();
          sh.moveTo(0, 0); sh.lineTo(run * steps, rise * steps); sh.lineTo(run * steps, rise * steps + 0.55); sh.lineTo(0, 0.55); sh.closePath();
          const g = new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: false });
          this.add(g, side, { x: sx * (w / 2 + 0.11) - 0.11, ry: Math.PI / 2 });
        }
      }
    });
  }

  column(x, y, z, r, h, color, cap = color) {
    this.add(new THREE.CylinderGeometry(r, r * 1.08, h, 8), color, { x, y: y + h / 2, z });
    this.box(x, y, z, r * 2.9, 0.22, r * 2.9, cap);
    return this.box(x, y + h - 0.28, z, r * 2.9, 0.28, r * 2.9, cap);
  }

  pyramid(x, y, z, w, h, color) {
    return this.add(new THREE.ConeGeometry(w / Math.SQRT2, h, 4, 1), color, { x, y: y + h / 2, z, ry: Math.PI / 4 });
  }

  cyl(x, y, z, r, h, color, { r2 = r, seg = 24, glow = 0, smooth = false } = {}) {
    return this.add(new THREE.CylinderGeometry(r2, r, h, seg), color, { x, y: y + h / 2, z, glow, smooth });
  }

  ball(x, y, z, r, color, { detail = 1, glow = 0, s = 1 } = {}) {
    return this.add(new THREE.IcosahedronGeometry(r, detail), color, { x, y, z, glow, s });
  }

  cypress(x, y, z, h, color) {
    this.cyl(x, y, z, 0.07, 0.4, '#7a5a62', { seg: 5 });
    this.add(new THREE.ConeGeometry(h * 0.17, h, 7), color, { x, y: y + 0.25 + h / 2, z });
    return this;
  }

  /** Figura con capa. */
  figure(x, y, z, color, { s = 1, head = '#f7d9c4' } = {}) {
    this.add(new THREE.ConeGeometry(0.24 * s, 0.85 * s, 9), color, { x, y: y + 0.42 * s, z });
    return this.ball(x, y + 0.88 * s, z, 0.12 * s, head);
  }

  flag(x, y, z, h, color, pole = '#5b4a78') {
    this.cyl(x, y, z, 0.045, h, pole, { seg: 5 });
    const sh = new THREE.Shape();
    sh.moveTo(0, 0); sh.quadraticCurveTo(0.7, 0.28, 1.3, -0.05); sh.quadraticCurveTo(1.8, -0.3, 2.3, -0.12);
    sh.quadraticCurveTo(1.7, -0.62, 1.2, -0.48); sh.quadraticCurveTo(0.6, -0.3, 0, -0.62); sh.closePath();
    return this.add(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), color, { x, y: y + h, z, ry: 0.5 });
  }

  crystal(x, y, z, r, color, glow = 0.35) {
    return this.add(new THREE.OctahedronGeometry(r), color, { x, y, z, s: [0.72, 1.25, 0.72], glow });
  }

  lantern(x, y, z, color = '#ffd98a') {
    this.box(x, y, z, 0.12, 0.7, 0.12, '#5b4a78');
    return this.box(x, y + 0.7, z, 0.28, 0.32, 0.28, color, { glow: 1 });
  }

  /** Masa de roca por bloques: ancha arriba, se deshace hacia abajo. */
  rock(radius, { cell = 2, depth = 11, ground, rock, seed = 1, square = false, cap = 0.3, hole = null, jag = 0.35 } = {}) {
    const r = rng(seed);
    const n = Math.ceil(radius / cell);
    for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
      const x = i * cell, z = j * cell;
      const d = square ? Math.max(Math.abs(x), Math.abs(z)) : Math.hypot(x, z);
      if (d > radius - cell * 0.35 + (r() - 0.5) * cell * jag * 2) continue;
      if (hole && hole(x, z)) continue;
      const h = 1.4 + depth * Math.pow(Math.max(0, 1 - d / (radius * 1.08)), 0.75) * (0.55 + r() * 0.6);
      this.box(x, -h - cap, z, cell, h, cell, rock);
      if (cap) this.box(x, -cap, z, cell, cap, cell, ground);
    }
    return this;
  }
}

/** Barco de papel y madera: casco, cubierta y vela de color. */
export function boatGeometry(sail) {
  const k = new Kit();
  const L = 1.5, W = 0.62, seg = 7;
  const rim = (s, y) => {
    const pts = [];
    for (let i = 0; i <= seg; i++) { const t = i / seg * 2 - 1; pts.push([t * L * s, y + Math.abs(t) ** 2.4 * 0.3 * s, W * s * (1 - Math.abs(t) ** 2.3)]); }
    return [...pts, ...pts.slice(1, -1).reverse().map(([x, yy, z]) => [x, yy, -z])];
  };
  const quads = (a, b) => {
    const v = [];
    a.forEach((p, i) => { const j = (i + 1) % a.length; v.push(...p, ...b[i], ...b[j], ...p, ...b[j], ...a[j]); });
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g;
  };
  const top = rim(1, 0.42), bot = rim(0.62, 0), inn = rim(0.88, 0.4), floor = rim(0.8, 0.2);
  k.add(quads(bot, top), '#c98f5c'); k.add(quads(top, inn), '#f6dba6'); k.add(quads(inn, floor), '#a86f4b');
  const cap = (pts) => { const v = []; for (let i = 1; i < pts.length - 1; i++) v.push(...pts[0], ...pts[i], ...pts[i + 1]); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); return g; };
  k.add(cap(floor), '#dfae74'); k.add(cap(bot), '#a86f4b');
  k.box(-0.1, 0.2, 0, 0.07, 1.75, 0.07, '#7d5266');
  const sh = new THREE.Shape(); sh.moveTo(0, 0); sh.quadraticCurveTo(0.75, 0.25, 1.05, 0.05); sh.lineTo(0, 1.35); sh.closePath();
  k.add(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), sail, { x: -0.04, y: 0.58, ry: 0.35, glow: 0.25 });
  k.box(-0.75, 0.24, 0, 0.36, 0.3, 0.36, '#f3a08f');
  k.box(0.72, 0.24, 0.02, 0.3, 0.22, 0.42, '#8fd0cf');
  return k.build();
}

/** Cortina de agua con estrías que caen y se deshacen en el cielo. */
export function waterfall(w, h, color) {
  const uniforms = { ...shared, uColor: { value: new THREE.Color(color) }, uAway: { value: 0 }, uSize: { value: new THREE.Vector2(w, h) } };
  const mat = new THREE.ShaderMaterial({
    uniforms, transparent: true, side: THREE.DoubleSide, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
    fragmentShader: /* glsl */`
      ${SKY_GLSL}
      uniform vec3 uColor; uniform float uTime, uAway; uniform vec2 uSize; varying vec2 vUv;
      void main(){
        vec2 p = vUv * uSize;
        float lane = floor(p.x / .16);
        float h = hash21(vec2(lane, 3.));
        float d = fract((p.y + uTime * (2.6 + h * 2.4)) / (3.5 + h * 4.) + h * 9.);
        float streak = step(.93 - h * .05, d) * step(.55, h) * step(.35, fract(p.x / .16));
        float edge = step(.12 + .14 * hash21(vec2(floor(p.y * 5. + uTime * 7.), 1.)), min(p.x, uSize.x - p.x));
        vec3 c = mix(uColor, vec3(1.), streak * .8);
        c = mix(c, vec3(1.), smoothstep(.985, 1., vUv.y) * .8);
        float a = edge * smoothstep(0., .75, vUv.y) * (1. - uAway);
        gl_FragColor = vec4(c, a * .92);
      }`
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  mesh.geometry.translate(0, -h / 2, 0);
  mesh.userData.away = uniforms.uAway;
  return mesh;
}

/** Halo suave para luna, faroles y cristales. */
let haloTex;
export function halo(color, size, opacity = 0.6) {
  if (!haloTex) {
    const c = document.createElement('canvas'); c.width = c.height = 128;
    const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,.45)'); g.addColorStop(0.6, 'rgba(255,255,255,.1)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, 128, 128);
    haloTex = new THREE.CanvasTexture(c);
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false }));
  s.scale.setScalar(size);
  s.userData.opacity = opacity;
  return s;
}

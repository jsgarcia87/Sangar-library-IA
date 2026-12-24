/**
 * Cosmos — escena, cámara y punteros. No sabe nada de paneles ni de textos:
 * avisa con callbacks de lo que se toca y obedece a focus() y openSheets().
 */
import * as THREE from '../public/vendor/three/three.module.min.js';
import { shared, SKY_GLSL, SUN, Kit, stoneMaterial, boatGeometry, halo, rng } from './kit.js';
import { WORLD, buildIsland, stoneGeometry, roseGeometry, roseSpots } from './islands.js';
import { Sheets } from './sheets.js';

THREE.ColorManagement.enabled = false;

const AZ = Math.PI / 4;
const RING = 37;
const HOME = { sky: ['#2a2158', '#7c73b6', '#94cbc2'], stars: 1 };
const SAILS = ['#ff7e67', '#ffd166', '#fff4e0', '#ef6f8f', '#7fd1c7'];

export class World {
  constructor(canvas, handlers = {}) {
    this.on = handlers; this.canvas = canvas;
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    const r = this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
    r.outputColorSpace = THREE.LinearSRGBColorSpace;
    r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; r.shadowMap.autoUpdate = false;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(24, 1, 1, 900);
    this.rig = {}; this.goal = {}; this.vel = {};
    this.islands = {}; this.focusId = null; this.boats = []; this.anim = [];
    this.sheets = new Sheets(r.capabilities.getMaxAnisotropy()); this.scene.add(this.sheets.group);
    this.pointer = new THREE.Vector2(9, 9); this.ray = new THREE.Raycaster(); this.panel = [0, 0];
    this.sky(); this.light(); this.archipelago(); this.clouds();
    this.setSky(HOME, true); this.input();
    addEventListener('resize', () => this.resize()); this.resize();
    this.frame(true);
  }

  /* ---------- escenario ---------- */

  sky() {
    const mat = new THREE.ShaderMaterial({ uniforms: shared, depthTest: false, depthWrite: false, vertexShader: 'void main(){ gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: `${SKY_GLSL} void main(){ gl_FragColor = vec4(skyColor(), 1.); }` });
    const q = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); q.frustumCulled = false; q.renderOrder = -10; this.scene.add(q);

    const r = rng(77), n = 900, pos = [], size = [];
    for (let i = 0; i < n; i++) { const a = r() * Math.PI * 2, y = r() * 1.7 - 0.95, k = Math.sqrt(Math.max(0, 1 - y * y)); pos.push(Math.cos(a) * k * 380, y * 380, Math.sin(a) * k * 380); size.push(r() ** 4 * 4 + 1.6); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('size', new THREE.Float32BufferAttribute(size, 1));
    this.uStars = { value: 1 }; this.uDpr = { value: 1 };
    const sm = new THREE.ShaderMaterial({
      uniforms: { ...shared, uStars: this.uStars, uDpr: this.uDpr }, transparent: true, depthWrite: false,
      vertexShader: 'attribute float size; uniform float uTime, uDpr; varying float vA; void main(){ vA = .55 + .45 * sin(uTime * (.4 + fract(size * 7.)) + size * 40.); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); gl_PointSize = size * uDpr; }',
      fragmentShader: 'uniform float uStars; uniform vec2 uRes; varying float vA; void main(){ vec2 p = abs(gl_PointCoord - .5); if (p.x + p.y > .5) discard; gl_FragColor = vec4(1., .96, .88, vA * uStars * smoothstep(.12, .6, gl_FragCoord.y / uRes.y)); }'
    });
    this.stars = new THREE.Points(g, sm); this.stars.renderOrder = -5; this.stars.frustumCulled = false; this.scene.add(this.stars);
  }

  light() {
    const l = this.sun = new THREE.DirectionalLight('#ffffff', 1); l.position.copy(SUN).multiplyScalar(110); l.castShadow = true;
    Object.assign(l.shadow.camera, { left: -58, right: 58, top: 58, bottom: -58, near: 20, far: 220 });
    l.shadow.mapSize.setScalar(Math.min(4096, this.renderer.capabilities.maxTextureSize)); l.shadow.bias = -0.0006; l.shadow.normalBias = 0.05; l.shadow.radius = 1.4;
    this.scene.add(l);
  }

  archipelago() {
    for (const id of Object.keys(WORLD)) this.raise(id);
    this.stoneMat = stoneMaterial({ top: '#ffffff', lit: '#ffd9c8', dim: '#8f7fb8', shade: '#8a86c4' });
    this.paths(); this.roseBed();
    // quien visita
    this.walker = new THREE.Mesh(new THREE.BufferGeometry(), this.islands.ideas.g.userData.mat); this.walker.castShadow = false; this.scene.add(this.walker);
    this.setWalker('ideas');
    this.renderer.shadowMap.needsUpdate = true;
  }

  /** Levanta una isla y la apunta en el mapa. */
  raise(id) {
      const w = WORLD[id], g = buildIsland(id);
      if (w.pos) g.position.set(...w.pos);
      else { const a = AZ - 0.72 + (w.ring / 7) * Math.PI * 2, R = RING + (w.far || 0); g.position.set(Math.sin(a) * R, w.lift, Math.cos(a) * R); }
      g.updateMatrixWorld(true);
      const hit = new THREE.Sphere(g.position.clone().setY(g.position.y + 2.5), w.radius * 0.95);
      const isle = this.islands[id] = { id, w, g, hit, away: 0, boats: [] };
      g.traverse((o) => {
        if (o !== g && (o.userData.float || o.userData.spin)) this.anim.push({ o, y: o.position.y, ...o.userData });
        if (o.isSprite) (isle.halos ||= []).push(o); if (o.userData.away) (isle.falls ||= []).push(o.userData.away);
      });
      this.scene.add(g); return isle;
  }

  /** Cambia la isla del centro por otra arquitectura u otro cielo, sin recargar. */
  rebuild(id) {
    const old = this.islands[id], groups = old.boats.map((b) => b.group), n = this.roses.count, mine = new Set(); this.setBoats(id, []);
    old.g.traverse((o) => { mine.add(o); if (o.isSprite) { o.material.map?.dispose(); o.material.dispose(); return; } if (o !== this.roses) o.geometry?.dispose(); if (o.material && !o.isInstancedMesh) o.material.dispose(); });
    this.anim = this.anim.filter((a) => !mine.has(a.o)); this.scene.remove(old.g); old.boatMat?.dispose();
    this.raise(id).away = old.away; this.paths(); this.roseBed(); this.setRoses(n); this.setBoats(id, groups); this.placed = false;
    this.setWalker(this.walkerIsle); this.renderer.shadowMap.needsUpdate = true;
  }

  /** Caminos de sillares entre el centro y cada isla. */
  paths() {
    const places = [], c = this.islands.ideas;
    for (const i of Object.values(this.islands)) {
      if (i === c) continue;
      const a = c.g.position, b = i.g.position, dir = b.clone().sub(a).setY(0), len = dir.length(); dir.normalize();
      const from = c.w.radius + 1.3, to = len - i.w.radius - (i.id === 'vault' ? 2.2 : 1.6), n = Math.max(3, Math.round((to - from) / 2.7));
      for (let s = 0; s < n; s++) { const t = n === 1 ? 0.5 : s / (n - 1), d = from + (to - from) * t; places.push([a.x + dir.x * d, a.y + (b.y - a.y) * (t * t * (3 - 2 * t)) - Math.sin(t * Math.PI) * 1.1, a.z + dir.z * d, Math.atan2(dir.x, dir.z) + (s % 2 ? 0.06 : -0.05), s * 0.7]); }
    }
    if (this.stones) { this.scene.remove(this.stones); this.stones.geometry.dispose(); this.stones.dispose(); }
    this.stones = new THREE.InstancedMesh(stoneGeometry('#fbe7cc', '#d9a9a6'), this.stoneMat, places.length); this.places = places; this.stones.visible = places.length > 0; this.moveStones(0); this.scene.add(this.stones);
  }

  roseBed() {
    const c = this.islands.ideas; if (this.roses) { this.roses.geometry.dispose(); this.roses.dispose(); }
    this.roseSpots = roseSpots(); const r = rng(5); this.roseSpots.sort(() => r() - 0.5);
    this.roses = new THREE.InstancedMesh(roseGeometry(), c.g.userData.mat, this.roseSpots.length); this.roses.count = 0; c.g.add(this.roses);
  }

  moveStones(t) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1);
    this.places.forEach(([x, y, z, ry, ph], i) => this.stones.setMatrixAt(i, m.compose(p.set(x, y + Math.sin(t * 0.6 + ph) * 0.14, z), q.setFromAxisAngle(UP, ry), one)));
    this.stones.instanceMatrix.needsUpdate = true;
  }

  clouds() {
    const tex = [1, 2, 3].map((seed) => {
      const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'), r = rng(seed * 31);
      const puffs = Array.from({ length: 30 }, () => { const t = r() * 2 - 1; return [256 + t * 190, 150 - (1 - t * t) * 62 * r() + 12, 24 + (1 - t * t) * 44 * r() + 10]; }).sort((a, b) => a[1] - b[1]);
      for (const [px, py, pr] of puffs) {
        const g = x.createRadialGradient(px - pr * 0.3, py - pr * 0.4, pr * 0.1, px, py, pr);
        g.addColorStop(0, 'rgba(255,255,255,.95)'); g.addColorStop(0.55, 'rgba(236,232,252,.6)'); g.addColorStop(1, 'rgba(214,208,244,0)'); x.fillStyle = g; x.fillRect(px - pr, py - pr, pr * 2, pr * 2);
      }
      x.globalCompositeOperation = 'destination-in'; const f = x.createLinearGradient(0, 90, 0, 226); f.addColorStop(0, '#000'); f.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = f; x.fillRect(0, 0, 512, 256);
      return new THREE.CanvasTexture(c);
    });
    this.cloudMats = tex.map((map) => new THREE.SpriteMaterial({ map, transparent: true, opacity: 0.6, depthWrite: false }));
    this.cloud = new THREE.Group(); const r = rng(99);
    for (let i = 0; i < 44; i++) {
      const s = new THREE.Sprite(this.cloudMats[i % 3]), a = r() * Math.PI * 2, d = 12 + r() * 78, k = 18 + r() * 24;
      s.position.set(Math.cos(a) * d, -15 - r() * 9 - (d < 48 ? 0 : -r() * 7), Math.sin(a) * d); s.scale.set(k, k / 2, 1); this.cloud.add(s);
    }
    this.scene.add(this.cloud);
  }

  /** counts: { islaId: [grupos] }. Un barco por grupo. */
  setBoats(id, groups) {
    const isle = this.islands[id];
    isle.boats.forEach((b) => this.scene.remove(b.mesh)); this.boats = this.boats.filter((b) => b.isle !== isle); isle.boats = [];
    if (groups.length < 2) return;
    this.sails ||= SAILS.map(boatGeometry);
    const R = isle.w.boats || isle.w.radius + 3.4;
    isle.boatMat ||= stoneMaterial(isle.w.tones);
    groups.forEach((g, i) => {
      const mesh = new THREE.Mesh(this.sails[i % SAILS.length], isle.boatMat); mesh.receiveShadow = false; mesh.scale.setScalar(1.2);
      const b = { mesh, isle, group: g, a: (i / groups.length) * Math.PI * 2, R: R + (i % 2) * 1.5, y: 0.4 + (i % 3) * 0.75, ph: i * 1.7, lift: 0 };
      this.scene.add(mesh); isle.boats.push(b); this.boats.push(b);
    });
    this.applyOrder();
  }

  setRoses(n) {
    const count = Math.min(n, this.roseSpots.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler();
    for (let i = 0; i < count; i++) { const [x, y, z, a, s] = this.roseSpots[i]; this.roses.setMatrixAt(i, m.compose(new THREE.Vector3(x, y, z), q.setFromEuler(e.set(a, a * 2, 0)), new THREE.Vector3(s, s, s).multiplyScalar(1.15))); }
    this.roses.count = count; this.roses.instanceMatrix.needsUpdate = true; this.roses.computeBoundingSphere();
  }

  setWalker(id) {
    const { w, g } = this.islands[id]; const k = new Kit(); k.figure(0, 0, 0, w.cloak, { s: 1.25 });
    this.walker.geometry.dispose(); this.walker.geometry = k.build(); this.walker.material = g.userData.mat; this.walker.position.copy(g.position).add(new THREE.Vector3(...w.stand)); this.walkerIsle = id; this.applyOrder();
  }

  /* ---------- cielo ---------- */

  setSky({ sky, stars }, now) {
    this.skyGoal = { c: sky.map((c) => new THREE.Color(c)), stars };
    if (now) { shared.uSkyTop.value.copy(this.skyGoal.c[0]); shared.uSkyMid.value.copy(this.skyGoal.c[1]); shared.uSkyBot.value.copy(this.skyGoal.c[2]); this.uStars.value = stars; }
  }

  /* ---------- cámara ---------- */

  get aspect() { return this.w / this.h; }

  frame(now) {
    const id = this.focusId, a = this.aspect, lift = this.sheetLift(id), fit = Math.max(1, 1.45 / a);
    const g = this.goal;
    if (!id) Object.assign(g, a < 0.9 ? { x: 2, y: -6, z: 2, dist: 172 * Math.min(2.5, 1.18 / a), phi: 0.98 } : { x: 1.5, y: -4, z: 1.5, dist: 172 * Math.max(1, 1.55 / a), phi: 0.56 });
    else {
      const p = this.islands[id].g.position, open = this.sheets.items.length > 0, top = open ? this.sheets.top : 0;
      Object.assign(g, { x: p.x, z: p.z, y: p.y + (open ? 1.6 + lift * 0.62 + top * 0.3 : WORLD[id].radius > 11 ? 2.6 : 1.8), dist: (open ? 56 + top * 0.9 + lift * 0.9 : WORLD[id].radius > 11 ? 88 : 68) * Math.min(1.75, Math.pow(fit, 0.86)), phi: open ? 0.3 : 0.46 });
    }
    if (this.keepTheta !== true) { const t = g.theta ?? AZ; g.theta = AZ + Math.round((t - AZ) / (Math.PI * 2)) * Math.PI * 2; }
    this.zoomBase = g.dist; g.ox = this.panel[0]; g.oy = this.panel[1]; this.smooth = 0.62;
    if (now || this.still.matches) this.jump();
  }

  /** Las láminas cuelgan por encima de lo más alto de la isla, visto desde la cámara. */
  sheetLift(id) { return id ? Math.max(3, WORLD[id].tall - 5.5) : 0; }

  jump() { for (const k in this.goal) { this.rig[k] = this.goal[k]; this.vel[k] = 0; } }

  /** Entrada: se empieza lejos y alto, y se baja hasta el archipiélago. */
  intro() { if (this.still.matches) return; Object.assign(this.rig, { dist: this.goal.dist * 1.7, phi: 1.05, theta: this.goal.theta - 0.9 }); this.smooth = 1.0; }

  setPanel(x, y) { this.panel = [x, y]; this.goal.ox = x; this.goal.oy = y; if (this.still.matches) { this.rig.ox = x; this.rig.oy = y; } }

  /** Enfoca una isla (o null para el mapa) y cuelga sus láminas. */
  focus(id, items = [], { group = null } = {}) {
    const changed = id !== this.focusId; this.focusId = id; this.activeGroup = group;
    const w = id && WORLD[id];
    if (items.length) this.sheets.show(items, w.sky, AZ, this.aspect); else this.sheets.clear();
    if (id) this.sheets.group.position.set(this.islands[id].g.position.x, this.islands[id].g.position.y + this.sheetLift(id), this.islands[id].g.position.z);
    this.setSky(w ? { sky: w.sky, stars: w.ink === 'dark' ? 0.35 : 1 } : HOME);
    if (id && changed) this.setWalker(id);
    this.applyOrder(); this.frame();
  }

  applyOrder() {
    // la isla enfocada se pinta después de las láminas, que cuelgan detrás
    for (const i of Object.values(this.islands)) { const o = i.id === this.focusId ? 2 : 0; i.g.traverse((m) => { if (m.isMesh) m.renderOrder = o; }); i.boats.forEach((b) => { b.mesh.renderOrder = o; }); }
    if (this.walker) this.walker.renderOrder = this.walkerIsle === this.focusId ? 2 : 0;
  }

  select(i) {
    this.sheets.setState(-1, i);
    if (i < 0 || !this.sheets.mesh || this.sheets.locked) return;
    // gira lo justo para que la lámina quede a la vista
    const full = Math.PI * 2; let d = (this.sheets.angleOf(i) - this.goal.theta) % full; if (d > Math.PI) d -= full; if (d < -Math.PI) d += full;
    if (Math.abs(d) > 0.45) { this.goal.theta += d - Math.sign(d) * 0.3; this.smooth = 0.4; }
  }

  /* ---------- punteros ---------- */

  input() {
    const el = this.canvas, pts = new Map(); let moved = 0, pinch = 0;
    const set = (e) => { const b = el.getBoundingClientRect(); this.pointer.set(((e.clientX - b.left) / b.width) * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); this.px = [e.clientX, e.clientY]; };
    el.addEventListener('pointerdown', (e) => { el.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); if (pts.size === 1) moved = 0; else moved = 99; set(e); });
    el.addEventListener('pointermove', (e) => {
      set(e); this.touch = e.pointerType === 'touch'; const p = pts.get(e.pointerId); if (!p) return;
      const dx = e.clientX - p[0], dy = e.clientY - p[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); moved += Math.abs(dx) + Math.abs(dy);
      if (pts.size === 2) { const [a, b] = [...pts.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]); if (pinch) this.zoom(pinch / d); pinch = d; return; }
      if (moved < 6) return;
      this.goal.theta -= dx * 0.0042; this.goal.phi = Math.max(0.08, Math.min(1.25, this.goal.phi + dy * 0.003)); this.smooth = 0.13; this.dragging = true; this.on.drag?.();
    });
    const up = (e) => {
      const tap = pts.size === 1 && moved < 6 && e.type === 'pointerup'; pts.delete(e.pointerId); pinch = 0; if (!pts.size) this.dragging = false;
      if (tap) { set(e); const h = this.hit(); this.on.pick?.(h); }
      if (e.pointerType === 'touch') this.pointer.set(9, 9);
    };
    el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
    el.addEventListener('pointerleave', () => { this.pointer.set(9, 9); });
    el.addEventListener('wheel', (e) => { e.preventDefault(); this.zoom(Math.exp(Math.max(-60, Math.min(60, e.deltaY)) * 0.0022)); }, { passive: false });
  }

  zoom(k) { this.goal.dist = Math.max(this.zoomBase * 0.42, Math.min(this.zoomBase * 1.45, this.goal.dist * k)); this.smooth = 0.18; }

  hit() {
    if (Math.abs(this.pointer.x) > 1) return null;
    this.ray.setFromCamera(this.pointer, this.camera);
    if (this.focusId) {
      const b = this.boats.filter((x) => x.isle.id === this.focusId).map((x) => ({ x, d: this.ray.ray.distanceSqToPoint(this.tmp.copy(x.mesh.position).setY(x.mesh.position.y + 0.8)) })).filter((x) => x.d < 1.7).sort((m, n) => m.d - n.d)[0];
      if (b) return { type: 'boat', group: b.x.group, island: this.focusId };
      const s = this.sheets.pick(this.ray, this.camDir); if (s >= 0) return { type: 'sheet', index: s };
      return null;
    }
    let best = null, bd = 1e9;
    for (const i of Object.values(this.islands)) { const p = this.ray.ray.intersectSphere(i.hit, this.tmp); if (p) { const d = p.distanceTo(this.camera.position); if (d < bd) { bd = d; best = i.id; } } }
    return best && { type: 'island', island: best };
  }

  /* ---------- bucle ---------- */

  resize() {
    this.w = innerWidth; this.h = innerHeight; const dpr = Math.min(devicePixelRatio || 1, 2);
    this.renderer.setPixelRatio(dpr); this.renderer.setSize(this.w, this.h, false); this.renderer.getDrawingBufferSize(shared.uRes.value); this.uDpr.value = dpr;
    this.camera.aspect = this.aspect; const was = this.lastAspect; this.lastAspect = this.aspect;
    if (was && Math.abs(was - this.aspect) > 0.02) this.on.reflow?.();
  }

  tmp = new THREE.Vector3();
  camDir = new THREE.Vector3(1, 0, 1).normalize();

  start() { let last = performance.now(); this.renderer.setAnimationLoop((t) => { const dt = Math.min(0.05, Math.max(0.001, (t - last) / 1000)); last = t; this.tick(dt); }); }

  tick(dt) {
    const still = this.still.matches, r = this.rig;
    if (!still) shared.uTime.value += dt; const t = shared.uTime.value;
    // muelle con amortiguación crítica: arranca y frena suave
    for (const k in this.goal) {
      const w = 2 / this.smooth, x = w * dt, e = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x), d = r[k] - this.goal[k], v = this.vel[k] || 0, q = (v + w * d) * dt;
      this.vel[k] = (v - w * q) * e; r[k] = this.goal[k] + (d + q) * e;
    }
    if (!this.focusId && !still && !this.dragging) this.goal.theta += dt * 0.008;
    const cp = Math.cos(r.phi); this.camDir.set(Math.sin(r.theta), 0, Math.cos(r.theta));
    this.camera.position.set(r.x + this.camDir.x * cp * r.dist, r.y + Math.sin(r.phi) * r.dist, r.z + this.camDir.z * cp * r.dist);
    this.camera.lookAt(r.x, r.y, r.z);
    this.camera.setViewOffset(this.w, this.h, r.ox || 0, r.oy || 0, this.w, this.h); this.camera.updateMatrixWorld();

    const k = still ? 1 : Math.min(1, dt * 2.1);
    ['uSkyTop', 'uSkyMid', 'uSkyBot'].forEach((n, i) => shared[n].value.lerp(this.skyGoal.c[i], k));
    this.uStars.value += (this.skyGoal.stars - this.uStars.value) * k;
    const tint = this.tint ||= new THREE.Color(); tint.copy(shared.uSkyBot.value).lerp(shared.uSkyMid.value, 0.25).lerp(this.white ||= new THREE.Color('#ffffff'), 0.4); this.cloudMats.forEach((m) => m.color.copy(tint));

    const open = this.sheets.items.length > 0;
    for (const i of Object.values(this.islands)) {
      // lo que no se mira se funde con el cielo; lo que estorba delante, desaparece
      const near = this.focusId && this.camera.position.distanceTo(i.g.position) < r.dist * 0.9;
      const goal = !this.focusId || this.focusId === i.id ? 0 : near ? 1 : open ? 0.95 : 0.8; i.away += (goal - i.away) * k;
      i.g.userData.mat.uniforms.uAway.value = i.away; if (i.boatMat) i.boatMat.uniforms.uAway.value = i.away;
      const seen = i.away < 0.97; i.g.visible = seen; i.boats.forEach((b) => { b.mesh.visible = seen; });
      i.falls?.forEach((u) => { u.value = i.away; }); i.halos?.forEach((h) => { h.material.opacity = h.userData.opacity * (1 - i.away); });
    }
    this.stoneMat.uniforms.uAway.value += ((this.focusId ? (open ? 0.9 : 0.55) : 0) - this.stoneMat.uniforms.uAway.value) * k;

    if (!still || !this.placed) {
      this.placed = true; this.moveStones(t);
      for (const a of this.anim) { if (a.float) a.o.position.y = a.y + Math.sin(t * 0.8 + (a.phase || 0)) * a.float; if (a.spin) a.o.rotation.y = t * a.spin; }
      this.cloud.rotation.y = t * 0.004;
    }
    for (const b of this.boats) {
      const p = b.isle.g.position, ang = b.a + t * 0.02, up = b.group.slug === this.activeGroup && b.isle.id === this.focusId; b.lift += ((up ? 1.6 : 0) - b.lift) * k;
      b.mesh.position.set(p.x + Math.sin(ang) * b.R, p.y + b.y + b.lift + Math.sin(t * 0.9 + b.ph) * 0.16, p.z + Math.cos(ang) * b.R); b.mesh.rotation.set(Math.sin(t * 0.7 + b.ph) * 0.05, ang, Math.sin(t * 0.8 + b.ph) * 0.04);
    }

    // qué hay debajo del puntero
    if (!this.dragging) {
      const h = this.touch ? null : this.hit(), key = h ? h.type + (h.index ?? h.group?.slug ?? h.island) : '';
      if (key !== this.hoverKey) { this.hoverKey = key; this.canvas.style.cursor = h ? 'pointer' : 'grab'; this.on.hover?.(h, this.px); this.sheets.hover = h?.type === 'sheet' ? h.index : -1; }
      else if (h) this.on.hoverMove?.(this.px);
    } else this.canvas.style.cursor = 'grabbing';
    this.sheets.update(dt, r.theta, this.camDir, still);
    this.on.frame?.();
    this.renderer.render(this.scene, this.camera);
  }

  /** Posición en pantalla de una isla, para su etiqueta. */
  screenOf(id) {
    const i = this.islands[id], v = this.tmp.copy(i.g.position); v.y -= 1; v.addScaledVector(this.camDir, i.w.radius * 0.9); v.project(this.camera);
    return [(v.x * 0.5 + 0.5) * this.w, (-v.y * 0.5 + 0.5) * this.h];
  }
}

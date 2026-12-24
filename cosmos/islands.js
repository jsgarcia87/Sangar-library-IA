/**
 * Cosmos — las ocho islas.
 * Cada una declara su sitio en el mapa, su cielo, sus tonos y cómo se levanta.
 * El frente de todas mira a la esquina (+x, +z).
 */
import * as THREE from '../public/vendor/three/three.module.min.js';
import { Kit, stoneMaterial, waterfall, halo, rng } from './kit.js';

const PI = Math.PI;

/** Sillar de paso entre islas y también base de las piedras que flotan delante. */
export function stoneGeometry(top, side) {
  const k = new Kit();
  k.box(0, -0.7, 0, 1.7, 0.55, 1.7, side); k.box(0, -0.15, 0, 1.7, 0.15, 1.7, top);
  return k.build();
}

export function roseGeometry() {
  const k = new Kit();
  k.ball(0, 0, 0, 0.2, '#e2263f', { detail: 0, glow: 0.25, s: [1, 0.85, 1] });
  k.ball(0.07, 0.09, 0.05, 0.13, '#ff5a63', { detail: 0, glow: 0.35 });
  return k.build();
}

const water = (k, x, z, w, d, y, color, seed) => {
  k.box(x, y - 0.1, z, w, 0.1, d, color, { glow: 0.55 });
  const r = rng(seed);
  for (let i = 0; i < w * d * 0.35; i++) k.box(x + (r() - 0.5) * (w - 0.6), y, z + (r() - 0.5) * (d - 0.3), 0.18 + r() * 0.3, 0.012, 0.05, '#ffffff', { glow: 0.75 });
};

export const WORLD = {
  /* ------------------------------------------------ Observatorio: tus ideas */
  ideas: {
    tall: 11, pos: [0, 1.5, 0], radius: 9, stand: [2.6, 0, 3.4], cloak: '#e2263f',
    sky: ['#120e42', '#4a3d9e', '#b293dc'], ink: 'light',
    tones: { top: '#ffffff', lit: '#dfe6ff', dim: '#6f72bd', shade: '#6c74c4' },
    build(k, g) {
      const S = '#8db0e6', S2 = '#7a9ddb', G = '#6fc3b4';
      k.rock(9, { ground: G, rock: '#6a6fb6', seed: 4, depth: 12, cap: 0.4 });
      k.cyl(0, 0, 0, 6.6, 0.25, '#86cdbd', { seg: 32 });
      k.cyl(0, 0.25, 0, 3.1, 0.18, S, { seg: 24 });
      const n = 8, R = 5.1, H = 5.2;
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) / n * PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
        k.at(x, 0.25, z, -a, () => {
          k.box(0, 0, 0, 1.05, 0.35, 1.05, S2); k.box(0, 0.35, 0, 0.72, H - 0.7, 0.72, S);
          k.box(0, H - 0.35, 0, 1.0, 0.35, 1.0, S2); k.box(0, H, 0, 0.8, 1.9, 0.8, S);
        });
        const b = (i + 1) / n * PI * 2, rr = R * Math.cos(PI / n);
        k.arches(Math.cos(b) * rr, H + 0.25, Math.sin(b) * rr, 2 * R * Math.sin(PI / n), 1.65, 0.62, S, { aw: 3.0, ah: 1.5, ry: PI / 2 - b });
        // costilla de la cúpula, en dovelas
        for (let s = 0; s < 6; s++) {
          const t0 = s / 6 * PI / 2, t = t0 + PI / 24;
          k.at(0, H + 2.0, 0, -a, () => k.box(Math.cos(t) * R, Math.sin(t) * 3.9 - 0.65, 0, 0.52, 1.32, 0.56, s % 2 ? S : S2, { rz: Math.atan2(Math.sin(t) * R, Math.cos(t) * 3.9) }));
        }
      }
      k.cyl(0, H + 5.55, 0, 0.75, 0.75, S2, { seg: 8 });
      const r = rng(11);
      for (let i = 0; i < 130; i++) {
        const a = r() * PI * 2, d = 6.8 + r() * 2.2;
        k.box(Math.cos(a) * d, 0, Math.sin(a) * d, 0.12, 0.16 + r() * 0.16, 0.12, ['#c9a8ff', '#f4d7ff', '#ff9fb0'][i % 3], { glow: 0.6 });
      }
      // matas al pie de algunas columnas
      this.spots = [];
      for (let i = 0; i < n; i++) {
        const a = (i + 0.5) / n * PI * 2, x = Math.cos(a) * R, z = Math.sin(a) * R;
        for (let j = 0; j < 5; j++) {
          const yy = 0.5 + j * 0.62 + r() * 0.2, o = r() * PI * 2;
          k.ball(x + Math.cos(o) * 0.42, yy, z + Math.sin(o) * 0.42, 0.42 - j * 0.045, '#3f9a86', { detail: 1 });
        }
        for (let j = 0; j < 12; j++) { const o = r() * PI * 2, q = 0.62 + r() * 0.2; this.spots.push([x + Math.cos(o) * q, 0.45 + r() * 4.4, z + Math.sin(o) * q, r() * 6, 0.8 + r() * 0.6]); }
      }
      // luna creciente
      const m = 0.95, off = 0.55, ir = Math.hypot(Math.cos(m) - off, Math.sin(m)), b = Math.atan2(Math.sin(m), Math.cos(m) - off);
      const sh = new THREE.Shape(); sh.absarc(0, 0, 1, m, PI * 2 - m, false); sh.absarc(off, 0, ir, -b, b, true);
      const moon = new Kit().add(new THREE.ExtrudeGeometry(sh, { depth: 0.22, bevelEnabled: false, curveSegments: 24 }), '#fff3d6', { glow: 1, s: 1.5, rz: -0.35 }).build();
      const mesh = new THREE.Mesh(moon, g.userData.mat); mesh.position.set(0, 5.6, 0); mesh.rotation.y = PI / 4; mesh.userData.float = 0.25; g.add(mesh);
      const h1 = halo('#c79bff', 13, 0.6); h1.position.set(0, 5.6, 0); h1.material.depthTest = false; g.add(h1);
    }
  },

  /* ------------------------------------------------ Puerto: Motion Vault */
  vault: {
    tall: 15.5, ring: 0, lift: -1.5, radius: 12, boats: 15.6, stand: [3.0, 3.35, 3.2], cloak: '#1d2340',
    sky: ['#9fe3d2', '#4cb2c4', '#1c4f8f'], ink: 'dark',
    tones: { top: '#ffffff', lit: '#ffe3b8', dim: '#c58a94', shade: '#6d9bc4' },
    build(k, g) {
      const Y = '#fbe3a0', Y2 = '#f6cf7d', P = '#f79a92', R = '#ec6f82', D = '#27497a', W = '#fdf3d0';
      k.rock(12, { ground: Y, rock: '#c98298', seed: 9, square: true, jag: 0.12, depth: 10, hole: (x, z) => z > -1 && z < 9 && x < 7 });
      k.rock(10, { ground: '#2c8fc0', rock: '#8a78b4', seed: 3, square: true, jag: 0, depth: 9, cap: 0.2 });
      water(k, -2.5, 4, 19, 10, -0.05, '#2f97c6', 5);
      // muelle trasero y torre de la puerta
      k.box(-1, 0, -6, 21, 2.2, 9, P); k.box(-1, 2.2, -6, 21.3, 0.25, 9.3, W);
      k.arches(-1, 0, -1.35, 21, 2.2, 0.5, P, { n: 7, aw: 1.7, ah: 1.75 });
      k.at(-3.4, 2.45, -6.4, 0, () => {
        k.box(0, 0, 0, 6.6, 6.4, 5.6, Y); k.box(0, 4.2, 0, 6.9, 0.28, 5.9, W); k.box(0, 6.4, 0, 7.1, 0.5, 6.1, P); k.crenels(0, 6.9, 0, 7.1, 6.1, Y2, { s: 0.55 });
        k.opening(-0.6, 0, 2.8, 2.0, 3.1, D); k.opening(3.3, 0.4, 0.3, 1.7, 2.8, D, { ry: PI / 2 });
        for (let i = 0; i < 6; i++) k.opening(-2.5 + i, 4.95, 2.8, 0.34, 0.7, '#8c3f63');
        for (let i = 0; i < 5; i++) k.opening(3.3, 4.95, -2 + i, 0.34, 0.7, '#8c3f63', { ry: PI / 2 });
        k.opening(2.2, 1.6, 2.8, 0.5, 1.0, '#ffd98a', { glow: 0.9 });
        k.box(-0.7, 7.0, -0.6, 3.6, 2.6, 3.2, Y2); k.box(-0.7, 9.6, -0.6, 4.0, 0.3, 3.6, W); k.crenels(-0.7, 9.9, -0.6, 4.0, 3.6, P);
        k.opening(-0.7, 7.5, 1.0, 1.0, 1.6, D); k.opening(1.1, 7.5, -0.6, 1.0, 1.6, D, { ry: PI / 2 });
        k.flag(-0.7, 9.9, -0.6, 3.0, '#e2574c');
      });
      // barrio rosa a la derecha
      k.at(6.8, 0, -6.2, 0, () => {
        k.box(0, 2.45, 0, 5.4, 9.2, 5.6, R); k.box(0, 11.65, 0, 5.8, 0.35, 6, '#ffd0c2'); k.crenels(0, 12, 0, 5.8, 6, R);
        k.box(1.4, 12, -1.2, 2.2, 2.6, 2.2, '#e35d7c'); k.pyramid(1.4, 14.6, -1.2, 2.7, 1.9, '#f7a072');
        k.opening(-0.6, 2.45, 2.8, 1.5, 2.6, '#6b2a5b'); k.opening(2.7, 6.4, 0.6, 1.3, 2.2, '#6b2a5b', { ry: PI / 2 }); k.opening(2.7, 6.4, -1.4, 1.3, 2.2, '#6b2a5b', { ry: PI / 2 });
        for (let i = 0; i < 3; i++) k.opening(-1.6 + i * 1.5, 7.6, 2.8, 0.6, 1.2, i === 1 ? '#ffd98a' : '#6b2a5b', { glow: i === 1 ? 0.9 : 0 });
        for (let i = 0; i < 5; i++) k.box(2.72, 3.2 + i * 0.36, 1.0, 0.08, 0.1, 3.2, '#ffc3b8');
      });
      k.box(9.5, 0, 1.2, 4.6, 5.0, 8.4, P); k.box(9.5, 5.0, 1.2, 4.9, 0.3, 8.7, '#ffe3cf'); k.parapet(9.5, 5.3, 1.2, 4.9, 8.7, '#ffd0c2');
      k.arches(7.0, 0, 1.2, 8.4, 4.4, 0.4, '#f7ab98', { n: 3, aw: 1.6, ah: 3.1, ry: PI / 2 });
      for (let i = 0; i < 3; i++) k.opening(11.8, 1.0, -1.6 + i * 2.7, 1.2, 2.4, '#7a3563', { ry: PI / 2 });
      k.box(9.4, 5.3, -0.4, 2.0, 0.9, 1.0, '#2c6f8f'); for (const s of [-1, 1]) k.box(9.4 + s * 0.9, 6.2, -0.4, 0.08, 0.8, 0.08, '#5b4a78'); k.box(9.4, 7.0, -0.2, 2.3, 0.14, 1.5, '#ff9e6b');
      // puente
      k.at(0, 0, 2.8, 0, () => {
        k.arches(-1.2, 0, 0, 16.4, 3.0, 2.0, Y2, { n: 3, aw: 3.6, ah: 2.6 }); k.box(-1.2, 3.0, 0, 16.6, 0.35, 2.3, W);
        for (let i = 0; i < 16; i++) k.box(-9 + i * 1.04, 3.35, 0, 0.05, 0.02, 2.2, '#d9b678');
      });
      k.stairs(6.5, 3.35, 2.8, 2.1, 5, 0.4, 0.36, W, { ry: -PI / 2 });
      [[-5.6, 2.6], [-3.4, 2.9], [-2.9, 2.5], [0.4, 3.0], [1.0, 2.6]].forEach(([x, z]) => k.figure(x, 3.35, z, '#22294d', { s: 0.95 }));
      // acueducto en ruina
      k.arches(-9.6, 0, -0.2, 7, 5.4, 1.5, Y, { n: 1, aw: 4.2, ah: 4.4, ry: PI / 2 }); k.box(-9.6, 5.4, -1.6, 1.7, 0.5, 3.2, W); k.box(-9.6, 5.9, -2.6, 1.7, 0.5, 1.2, W); k.box(-9.6, 5.4, 2.4, 1.6, 0.4, 1.1, W);
      // barcas en la dársena
      for (const [x, z, a, c] of [[-4.6, 6.6, 0.5, '#8a5a50'], [0.2, 7.2, -0.35, '#e0a568'], [3.8, 5.4, -0.7, '#e8b878']]) {
        k.at(x, 0, z, a, () => { k.box(0, 0, 0, 2.2, 0.34, 0.9, c); k.box(0, 0.34, 0, 1.8, 0.03, 0.6, '#7a4a48'); k.pyramid(1.25, 0, 0, 0.6, 0.5, c); k.figure(-0.3, 0.34, 0, '#f2f0ea', { s: 0.8 }); });
      }
      k.cypress(-10.4, 2.45, -8.6, 3.2, '#2f8f8a'); k.cypress(-9.2, 2.45, -9.4, 2.5, '#38a08f'); k.cypress(2.4, 2.45, -9.2, 3.0, '#2f8f8a');
      const f = waterfall(8, 13, '#4fb4d4'); f.position.set(-3, -0.1, 9.05); g.add(f);
    }
  },

  /* ------------------------------------------------ Palacio: Prompts */
  prompts: {
    tall: 13, ring: 1, lift: 2.5, radius: 9, boats: 12.4, stand: [2.2, 4.75, 0.6], cloak: '#5b1f45',
    sky: ['#6d5f92', '#7f93ad', '#8cc2b3'], ink: 'light',
    tones: { top: '#fff6e2', lit: '#ffc9b0', dim: '#a27f9e', shade: '#7580b0' },
    build(k) {
      const S = '#fbe3c0', S2 = '#f3cfa9', D = '#4c5590', V = '#7c3358';
      k.rock(9, { ground: S, rock: '#d9a598', seed: 21, square: true, jag: 0.25, depth: 8 });
      k.box(1.6, 0, 1.8, 11.6, 1.5, 10.4, S); k.parapet(1.6, 1.5, 1.8, 11.6, 10.4, S2); k.crenels(1.6, 1.85, 1.8, 11.6, 10.4, S, { gap: 1.9, s: 0.5, h: 0.28 });
      // logia abierta
      k.at(2.2, 1.5, 0.6, 0, () => {
        k.box(0, 0, 0, 6.2, 0.12, 6.2, S2);
        k.arches(0, 0, 2.85, 6.2, 3.0, 0.5, S, { n: 3, aw: 1.45, ah: 2.6 }); k.arches(2.85, 0, 0, 6.2, 3.0, 0.5, S, { n: 3, aw: 1.45, ah: 2.6, ry: PI / 2 });
        k.box(-2.85, 0, 0, 0.5, 3.0, 6.2, S2); k.box(0, 0, -2.85, 6.2, 3.0, 0.5, S2); k.box(0, 3.0, 0, 6.5, 0.25, 6.5, S); k.parapet(0, 3.25, 0, 6.5, 6.5, S, { h: 0.45 });
        const r = rng(8);
        for (const [x, z] of [[1.03, 3.12], [-1.03, 3.12], [3.12, 3.12], [3.12, -1.03], [3.12, 1.03]]) for (let i = 0; i < 9; i++) k.box(x + (r() - 0.5) * 0.4, 0.2 + i * 0.27, z + (r() - 0.5) * 0.2, 0.22, 0.13, 0.1, V, { rz: r() * 2, ry: r() * 3 });
      });
      // campanario
      k.at(0.4, 1.5, -5.2, 0, () => {
        k.box(0, 0, 0, 4.4, 5.6, 4.2, S); k.box(0, 5.6, 0, 4.7, 0.25, 4.5, S); k.parapet(0, 5.85, 0, 4.7, 4.5, S2);
        k.opening(0.6, 3.3, 2.1, 0.8, 1.7, D); k.opening(2.2, 3.3, 0.2, 0.8, 1.7, D, { ry: PI / 2 });
        k.arches(0, 5.85, 0.95, 2.2, 3.0, 0.3, S, { n: 2, aw: 0.72, ah: 2.4 }); k.arches(0, 5.85, -0.95, 2.2, 3.0, 0.3, S, { n: 2, aw: 0.72, ah: 2.4 });
        k.arches(0.95, 5.85, 0, 2.2, 3.0, 0.3, S, { n: 2, aw: 0.72, ah: 2.4, ry: PI / 2 }); k.arches(-0.95, 5.85, 0, 2.2, 3.0, 0.3, S, { n: 2, aw: 0.72, ah: 2.4, ry: PI / 2 });
        k.box(0, 8.85, 0, 2.5, 0.22, 2.5, S); k.pyramid(0, 9.07, 0, 2.4, 2.2, S2); k.ball(0, 7.6, 0, 0.42, '#ffcf7a', { glow: 0.5 }); k.flag(0, 11, 0, 1.6, V);
      });
      // ala izquierda y escalinata
      k.at(-6.3, 0, 1.4, 0, () => {
        k.box(0, 0, 0, 4.6, 3.3, 7.4, S); k.box(0, 3.3, 0, 4.8, 0.2, 7.6, S); k.parapet(0, 3.5, 0, 4.8, 7.6, S2);
        for (let i = 0; i < 3; i++) k.opening(-1.0 + i, 1.5, 3.7, 0.7, 1.4, D);
        k.arches(0, -2.4, 3.6, 4.6, 2.4, 0.4, S2, { n: 4, aw: 0.8, ah: 1.9 });
      });
      k.stairs(-4.9, 3.5, -2.2, 2.2, 9, 0.31, 0.36, S, { ry: -PI / 2, side: S2 }); k.box(-5.4, 0, -4.6, 5.8, 3.3, 5.0, S); 
      // embarcadero
      k.stairs(4.4, 0, 8.6, 2.4, 5, 0.3, 0.32, S, { ry: 0 }); k.box(4.6, -0.35, 9.6, 3.6, 0.45, 2.6, S);
      k.cypress(6.6, 1.5, -2.6, 3.0, '#6d6a9e'); k.cypress(6.3, 1.5, 5.6, 2.1, '#7c74a8');
    }
  },

  /* ------------------------------------------------ Cascada: Guías y glosario */
  glosario: {
    tall: 6.5, ring: 2, lift: 0, radius: 9.5, boats: 12.4, stand: [4.0, 1.0, 4.2], cloak: '#ffffff',
    sky: ['#6fa9b3', '#b5d9ca', '#4d625e'], ink: 'dark',
    tones: { top: '#ffffff', lit: '#e9e6ea', dim: '#8d7f99', shade: '#7f93a0' },
    build(k, g) {
      const L = '#d6e64c', L2 = '#c3d63c', G = '#a9a3ad', W = '#b9dedd';
      const river = (x, z) => Math.abs(x - 0.4 - Math.sin(z * 0.25) * 0.8) < 2.1;
      k.rock(9.5, { cell: 1.9, ground: L, rock: G, seed: 31, depth: 13, hole: (x, z) => river(x, z) });
      water(k, 0.4, 0, 5.6, 18.4, -0.25, W, 7); k.box(0.4, -7, -0.4, 5.4, 6.7, 16.6, '#9c93a5');
      const r = rng(17);
      for (let i = 0; i < 34; i++) {
        const s = i % 2 ? 1 : -1, z = -8 + r() * 14.5, x = (s > 0 ? 3.6 : -2.9) + s * r() * 4.4;
        if (Math.hypot(x, z) > 8.6) continue;
        const back = Math.max(0, (2.5 - z) / 10), h = 0.5 + back * 4.6 * r() + r() * 0.7, w = 1.1 + r() * 1.7;
        k.box(x, 0, z, w, h, w * (0.7 + r() * 0.5), G); k.box(x, h, z, w + 0.08, 0.16, w + 0.08, r() > 0.5 ? L : L2);
      }
      // peñasco con cueva y pedestal
      k.box(0.3, -0.3, -2.4, 2.8, 4.2, 2.4, G); k.box(0.3, 3.9, -2.4, 2.9, 0.2, 2.5, L); k.box(-0.6, -0.3, -4.2, 2.6, 6.2, 2.0, '#9b94a2'); k.box(-0.6, 5.9, -4.2, 2.7, 0.2, 2.1, L); k.opening(0.5, -0.1, -1.2, 1.2, 2.7, '#4a4258');
      k.box(4.0, 0, 4.2, 3.0, 0.8, 3.0, G); k.box(4.0, 0.8, 4.2, 3.1, 0.2, 3.1, L);
      k.cyl(5.0, 1.0, 3.4, 0.6, 0.32, '#f4efe9', { seg: 8 }); k.cyl(5.0, 1.32, 3.4, 0.4, 0.05, '#6d5a8a', { seg: 8 });
      k.box(-0.6, -0.3, 3.2, 1.1, 0.7, 1.0, G); k.box(-0.6, 0.4, 3.2, 1.15, 0.12, 1.05, L);
      for (const [x, z, h] of [[-6.5, 1.2, 2.6], [-5.6, 3.6, 1.8], [6.8, -1.5, 2.8], [-7.2, -1.2, 3.2]]) k.cypress(x, 0.1, z, h, '#5f9a7a');
      const c = new THREE.Mesh(new Kit().crystal(0, 0, 0, 0.62, '#1fa39a', 0.35).build(), g.userData.mat); c.position.set(5.0, 2.45, 3.4); c.userData.float = 0.18; c.userData.spin = 0.5; g.add(c);
      const h = halo('#8ff0e0', 4.5, 0.6); h.position.copy(c.position); g.add(h);
      const f = waterfall(5.4, 15, '#c9e8dd'); f.position.set(0.4, -0.25, 9.25); g.add(f);
    }
  },

  /* ------------------------------------------------ Teatro: Storyboards */
  storyboards: {
    tall: 11.5, ring: 3, lift: 3.5, radius: 9, boats: 12.4, stand: [2.4, 0, 5.0], cloak: '#ffe3cf',
    sky: ['#4b2a6b', '#c96a96', '#ffc7a3'], ink: 'light',
    tones: { top: '#ffffff', lit: '#ffd2c4', dim: '#a5628f', shade: '#8a68ac' },
    build(k, g) {
      const P = '#f08aa0', P2 = '#e3728f', C = '#ffd4c0', D = '#5a2458';
      k.rock(9, { ground: C, rock: '#c5708f', seed: 41, depth: 11, square: true, jag: 0.3 });
      // marcos en escalera: un plano detrás de otro
      for (let i = 0; i < 5; i++) {
        const y = i * 1.35, z = 3.6 - i * 2.3, x = -5.6 + i * 1.15;
        k.box(x + 0.4, 0, z, 6.0 + i * 0.2, y + 0.3, 2.3, i % 2 ? P : P2); k.box(x + 0.4, y + 0.3, z, 6.2 + i * 0.2, 0.18, 2.35, C);
        k.arches(x, y + 0.48, z - 0.5, 4.4, 4.2, 0.55, i % 2 ? P2 : P, { aw: 2.9, ah: 3.6 }); k.box(x, y + 4.68, z - 0.5, 4.8, 0.24, 0.85, C);
      }
      k.stairs(3.1, 0, 5.2, 2.0, 21, 0.3, 0.5, C, { side: P });
      k.box(3.2, 0, -6.6, 5.6, 6.3, 3.0, P2); k.box(3.2, 6.3, -6.6, 5.9, 0.25, 3.3, C); k.crenels(3.2, 6.55, -6.6, 5.9, 3.3, P);
      k.opening(3.1, 0.2, -5.1, 0.1, 0.1, D);
      // pantalla
      k.box(7.0, 0, 0.4, 1.2, 1.2, 7.2, P2); k.box(7.0, 1.2, 0.4, 0.5, 4.4, 6.8, D); k.box(6.72, 1.55, 0.4, 0.06, 3.7, 6.1, '#ffe9c4', { glow: 0.95 }); k.box(7.28, 1.55, 0.4, 0.06, 3.7, 6.1, '#ffe9c4', { glow: 0.95 });
      k.pyramid(7.34, 2.5, 0.4, 0.01, 0.01, P); const tri = new THREE.Shape(); tri.moveTo(-0.55, -0.75); tri.lineTo(0.8, 0); tri.lineTo(-0.55, 0.75); tri.closePath();
      k.add(new THREE.ExtrudeGeometry(tri, { depth: 0.05, bevelEnabled: false }), P2, { x: 7.31, y: 3.4, z: 0.4, ry: PI / 2, glow: 0.8 });
      for (let i = 0; i < 4; i++) k.box(5.0 - i * 0.0, 0, 4.2 + i * 0.95, 1.8, 0.3, 0.45, P);
      k.lantern(-1.2, 0, 7.2); k.lantern(6.6, 0, 6.4); k.cypress(-7.2, 0, 6.6, 2.2, '#8c4a7e'); k.cypress(7.4, 0, -4.4, 3.4, '#8c4a7e');
      const h = halo('#ffdca8', 9, 0.4); h.position.set(8.2, 3.4, 0.4); g.add(h);
    }
  },

  /* ------------------------------------------------ Relojería: Expresiones AE */
  expresiones: {
    tall: 14.5, ring: 4, lift: 0.5, far: 8, radius: 8, boats: 0, stand: [3.4, 0.2, 3.6], cloak: '#ffcf6b',
    sky: ['#0f3350', '#2f8a90', '#f0d8a2'], ink: 'light',
    tones: { top: '#ffffff', lit: '#fbe9c4', dim: '#6a93a8', shade: '#5f8aa8' },
    build(k, g) {
      const T = '#8fd3c4', T2 = '#6fbfb4', C = '#fdf0cf', O = '#f5b95f', D = '#1d4a66';
      k.rock(8, { ground: C, rock: '#5fa7a5', seed: 51, depth: 13 });
      k.cyl(0, 0, 0, 5.6, 0.5, T2, { seg: 12 }); k.cyl(0, 0.5, 0, 5.8, 0.18, C, { seg: 12 });
      k.cyl(0, 0.68, 0, 3.1, 4.6, T, { seg: 8, r2: 2.7 }); k.cyl(0, 5.28, 0, 3.2, 0.3, C, { seg: 8 });
      k.cyl(0, 5.58, 0, 2.1, 3.6, T2, { seg: 8, r2: 1.9 }); k.cyl(0, 9.18, 0, 2.5, 0.3, C, { seg: 8 });
      for (let i = 0; i < 8; i++) { const a = (i + 0.5) / 8 * PI * 2; k.column(Math.cos(a) * 1.8, 9.48, Math.sin(a) * 1.8, 0.14, 1.9, C); }
      k.cyl(0, 11.38, 0, 2.3, 0.25, C, { seg: 16 }); k.add(new THREE.SphereGeometry(2.1, 16, 7, 0, PI * 2, 0, PI / 2), O, { y: 11.63, smooth: true }); k.cyl(0, 13.6, 0, 0.06, 1.3, D, { seg: 5 });
      k.ball(0, 10.4, 0, 0.62, '#ffe39a', { detail: 2, glow: 1 });
      for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 + PI / 8, f = PI / 2 - a; if (i % 2 === 0) k.opening(Math.cos(a) * 2.72, 1.0, Math.sin(a) * 2.72, 1.1, 2.3, D, { ry: f }); k.opening(Math.cos(a) * 1.88, 6.6, Math.sin(a) * 1.88, 0.55, 1.2, i % 3 ? D : '#ffd98a', { ry: f, glow: i % 3 ? 0 : 0.9 }); }
      // escalera de caracol
      for (let i = 0; i < 22; i++) { const a = -i * 0.26 + 1.4, y = 0.68 + i * 0.21; k.box(Math.cos(a) * 3.7, y - 0.14, Math.sin(a) * 3.7, 1.5, 0.2, 0.95, C, { ry: -a }); }
      k.box(-5.4, 0, 3.6, 1.6, 1.3, 1.6, T2); k.box(-5.4, 1.3, 3.6, 1.8, 0.15, 1.8, C); k.cypress(5.6, 0, -2.6, 2.8, '#2f7f80'); k.cypress(-5.8, 0, -2.4, 3.4, '#2f7f80');
      // anillos que giran, como curvas de velocidad
      const ring = (r, t, col, teeth) => { const q = new Kit(); q.add(new THREE.TorusGeometry(r, t, 6, 56), col, { rx: PI / 2, smooth: true, glow: 0.15 }); for (let i = 0; i < teeth; i++) { const a = i / teeth * PI * 2; q.box(Math.cos(a) * (r + t), -0.12, Math.sin(a) * (r + t), 0.42, 0.24, 0.24, col, { ry: -a }); } return q.build(); };
      [[5.0, 0.13, O, 28, 7.4, 0.16, 0.25], [4.1, 0.1, C, 0, 8.3, -0.24, -0.4], [6.2, 0.08, '#ff8e7a', 0, 6.6, -0.1, 0.12]].forEach(([r, t, c, n, y, spin, tilt]) => {
        const m = new THREE.Mesh(ring(r, t, c, n), g.userData.mat); m.position.y = y; m.rotation.z = tilt; m.userData.spin = spin; g.add(m);
        const b = new THREE.Mesh(new Kit().ball(r, 0, 0, 0.3, '#ffe9b8', { glow: 0.9 }).build(), g.userData.mat); m.add(b);
      });
      const h = halo('#ffd98a', 9, 0.6); h.position.set(0, 10.4, 0); g.add(h);
    }
  },

  /* ------------------------------------------------ Jardín de monolitos: Herramientas IA */
  herramientas: {
    tall: 9, ring: 5, lift: 1.5, radius: 8.6, boats: 0, stand: [3.0, 0.35, 5.2], cloak: '#ff7e67',
    sky: ['#1c2a66', '#6c79cc', '#f6bcc0'], ink: 'light',
    tones: { top: '#ffffff', lit: '#ffdcd6', dim: '#8078bd', shade: '#7078c0' },
    build(k, g) {
      const S = '#c9c6ef', S2 = '#aba8e2', C = '#ff9a86', W = '#f3ecff', D = '#38357c';
      k.rock(8.6, { ground: W, rock: '#8f8ad0', seed: 61, depth: 12 });
      k.cyl(0, 0, 0, 7.0, 0.35, S, { seg: 10 }); k.cyl(0, 0.35, 0, 4.2, 0.02, C, { seg: 10 }); k.cyl(0, 0.37, 0, 3.6, 0.02, S, { seg: 10 });
      // un monolito por herramienta
      for (let i = 0; i < 10; i++) {
        const a = i / 10 * PI * 2 + 0.31, h = 3.0 + ((i * 7) % 10) * 0.34 + (Math.cos(a - PI * 1.25) > 0 ? 1.8 : -0.8);
        k.at(Math.cos(a) * 5.6, 0.35, Math.sin(a) * 5.6, -a, () => {
          k.box(0, 0, 0, 1.5, 0.3, 1.5, S2); k.cyl(0, 0.3, 0, 0.78, h, i % 3 ? S2 : C, { seg: 4, r2: 0.55 }); k.pyramid(0, 0.3 + h, 0, 1.1, 0.9, i % 3 ? W : '#ffd0a8');
          k.box(-0.56, h * 0.62, 0, 0.1, 0.5, 0.2, '#ffe39a', { glow: 1 });
        });
      }
      k.cyl(0, 0.39, 0, 1.5, 0.7, S2, { seg: 8 }); k.cyl(0, 1.09, 0, 1.7, 0.16, W, { seg: 8 }); k.box(0, 1.25, 0, 0.2, 0.5, 0.2, D);
      const c = new THREE.Mesh(new Kit().crystal(0, 0, 0, 1.25, '#ff7e67', 0.45).build(), g.userData.mat); c.position.y = 4.3; c.userData.float = 0.35; c.userData.spin = 0.35; g.add(c);
      const h = halo('#ffb09a', 10, 0.7); h.position.y = 4.3; g.add(h);
      k.figure(-1.6, 0.39, 2.4, D); k.figure(-1.0, 0.39, 2.9, '#6b4aa0', { s: 0.85 });
    }
  },

  /* ------------------------------------------------ Zigurat modular: Componentes UI */
  ui: {
    tall: 13, ring: 6, lift: -0.5, radius: 9, boats: 12.4, stand: [6.4, 0.6, 6.4], cloak: '#7a4fd0',
    sky: ['#7f78c4', '#c6bdea', '#fbdcd6'], ink: 'dark',
    tones: { top: '#ffffff', lit: '#ffe9e2', dim: '#a99ad8', shade: '#9d9ade' },
    build(k, g) {
      const W = '#fbf4ff', L = '#ddd2fa', C = '#ffb3a3', Y = '#ffe0a0', M = '#a9e0d4', D = '#5b4a98';
      k.rock(9, { ground: W, rock: '#c0b2ec', seed: 71, depth: 10, square: true, jag: 0.2 });
      const tier = [[13, 1.6], [9.6, 1.9], [6.4, 2.1], [3.4, 2.4]]; let y = 0;
      tier.forEach(([w, h], i) => {
        k.box(-1, y, -1, w, h, w, [L, C, L, Y][i]); k.box(-1, y + h, -1, w + 0.25, 0.18, w + 0.25, W);
        const n = [5, 4, 3, 1][i];
        for (let j = 0; j < n; j++) { const o = (j - (n - 1) / 2) * w / n; k.opening(-1 + o, y + 0.2, -1 + w / 2, 0.8, h * 0.72, (i + j) % 3 ? D : '#ffd98a', { glow: (i + j) % 3 ? 0 : 0.9 }); k.opening(-1 + w / 2, y + 0.2, -1 + o, 0.8, h * 0.72, D, { ry: PI / 2 }); }
        y += h + 0.18;
      });
      k.arches(-1, y, 0.0, 3.0, 2.4, 0.4, W, { n: 2, aw: 0.9, ah: 1.9 }); k.arches(-1, y, -2.0, 3.0, 2.4, 0.4, W, { n: 2, aw: 0.9, ah: 1.9 }); k.box(-1, y + 2.4, -1, 3.3, 0.25, 2.7, W); k.pyramid(-1, y + 2.65, -1, 2.9, 1.7, C);
      k.stairs(2.2, 0, 8.4, 1.8, 6, 0.3, 0.5, W); k.stairs(2.0, 1.78, 5.6, 1.6, 6, 0.33, 0.29, W);
      // módulos sueltos que flotan alrededor
      const mods = [[7.2, 3.2, -2, 1.5, M], [6.6, 5.6, 1.6, 0.9, C], [-7.6, 6.2, 1.8, 1.3, Y], [-6.2, 9.0, -3.2, 0.9, M], [3.8, 9.4, -5, 1.2, L], [-3.4, 4.6, 7.2, 0.9, C]];
      mods.forEach(([x, yy, z, s, c], i) => { const q = new Kit(); q.box(0, 0, 0, s, s, s, c); q.box(0, s, 0, s + 0.1, 0.12, s + 0.1, W); q.opening(0, 0.1, s / 2, s * 0.45, s * 0.7, D); q.opening(s / 2, 0.1, 0, s * 0.45, s * 0.7, D, { ry: PI / 2 }); const m = new THREE.Mesh(q.build(), g.userData.mat); m.position.set(x, yy, z); m.userData.float = 0.3 + i * 0.03; m.userData.phase = i * 1.3; g.add(m); });
      k.box(6.4, 0, 6.4, 2.2, 0.45, 2.2, L); k.box(6.4, 0.45, 6.4, 2.3, 0.15, 2.3, W); k.cypress(-8, 0, 5.8, 2.6, '#8f7fd0'); k.cypress(7.8, 0, -6.4, 3.0, '#8f7fd0');
    }
  }
};

/* ---------- isla de cada persona ---------- */

/** Las arquitecturas y los cielos que se pueden mezclar. Los nombres clave son los que guarda la API. */
export const SHAPES = { observatorio: ['Observatorio', 'ideas'], puerto: ['Puerto', 'vault'], palacio: ['Palacio', 'prompts'], cascada: ['Cascada', 'glosario'], teatro: ['Teatro', 'storyboards'], faro: ['Faro', 'expresiones'], monolitos: ['Monolitos', 'herramientas'], zigurat: ['Zigurat', 'ui'] };
export const SKIES = { noche: ['Noche', 'ideas'], laguna: ['Laguna', 'vault'], malva: ['Malva', 'prompts'], niebla: ['Niebla', 'glosario'], ocaso: ['Ocaso', 'storyboards'], arena: ['Arena', 'expresiones'], alba: ['Alba', 'herramientas'], lila: ['Lila', 'ui'] };
const ORIGINAL = { ...WORLD };
export const skyOf = (sky) => ORIGINAL[(SKIES[sky] || SKIES.noche)[1]].sky;

/** Deja solo la isla del centro. Las demás siguen sirviendo de molde para `dress`. */
export function alone() { for (const id of Object.keys(WORLD)) if (id !== 'ideas') delete WORLD[id]; }

/** Viste la isla del centro con una arquitectura y un cielo. Hay que reconstruirla después. */
export function dress(shape, sky) {
  const a = ORIGINAL[(SHAPES[shape] || SHAPES.observatorio)[1]], b = ORIGINAL[(SKIES[sky] || SKIES.noche)[1]];
  WORLD.ideas = { ...a, pos: ORIGINAL.ideas.pos, sky: b.sky, ink: b.ink, tones: b.tones, cloak: ORIGINAL.ideas.cloak };
}

/** Donde no hay columnas, las rosas crecen por el borde de la isla. */
export function roseSpots() {
  const w = WORLD.ideas; if (w.spots) return [...w.spots];
  const r = rng(23); return Array.from({ length: 96 }, () => { const a = r() * PI * 2, d = w.radius * (0.86 + r() * 0.1); return [Math.cos(a) * d, 0.2 + r() * 0.25, Math.sin(a) * d, r() * 6, 0.8 + r() * 0.6]; });
}

export function buildIsland(id) {
  const w = WORLD[id];
  const g = new THREE.Group();
  g.userData.mat = stoneMaterial(w.tones);
  const kit = new Kit();
  w.build(kit, g);
  const mesh = new THREE.Mesh(kit.build(), g.userData.mat);
  mesh.castShadow = mesh.receiveShadow = true;
  g.add(mesh);
  return g;
}

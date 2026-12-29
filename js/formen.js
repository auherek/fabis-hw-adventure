// Bausteine der Landschaft: Pflanzen, Steine, Laternen und andere kleine Körper, die vielfach gezeichnet werden.
import * as THREE from '../lib/three.module.js';
import { rauschen } from './gelaende.js';
import { MUSTER, NUMMER } from './muster.js';
import { bemustere } from './oberflaeche.js';

/**
 * Mehrere einfarbige Körper [Geometrie, Farbe, Muster] zu einem Netz mit Eckfarben zusammenfassen.
 * Das Muster (Name aus muster.js, ohne Angabe glatt) wird in Metern aufgelegt: quer waagerecht, hoch die Fläche hinauf, auch auf Dachschrägen.
 */
export function verschmelze(teile) {
  const pos = [], nor = [], col = [], mus = [], c = new THREE.Color(), [A, B, C, q, h] = Array.from({ length: 5 }, () => new THREE.Vector3());
  for (const [geo, f, muster = 'glatt'] of teile) {
    const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position.array, n = g.attributes.normal.array;
    c.set(f);
    for (let i = 0; i < p.length; i++) { pos.push(p[i]); nor.push(n[i]); }
    for (let i = 0; i < p.length; i += 3) col.push(c.r, c.g, c.b);
    const nr = NUMMER[muster], gross = MUSTER[muster].gross;
    for (let i = 0; i < p.length; i += 9) {
      if (!nr) { mus.push(0, 0, 0, 0, 0, 0, 0, 0, 0); continue; }
      A.fromArray(p, i); B.fromArray(p, i + 3); C.fromArray(p, i + 6); q.subVectors(B, A); h.subVectors(C, A).cross(q).negate().normalize();     // h = Flächennormale
      if (Math.abs(h.y) > 0.98) q.set(1, 0, 0); else q.set(h.z, 0, -h.x).normalize();
      h.cross(q);
      for (const e of [A, B, C]) mus.push(e.dot(q) / gross, e.dot(h) / gross, nr);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('muster', new THREE.Float32BufferAttribute(mus, 3));
  return g;
}
export const eckig = (flach = true) => bemustere(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: flach }));
export const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
export const rohr = (oben, unten, h, x = 0, y = 0, z = 0, n = 8) => new THREE.CylinderGeometry(oben, unten, h, n).translate(x, y, z);
export const kugel = (r, x = 0, y = 0, z = 0, n = 10) => new THREE.SphereGeometry(r, n, Math.ceil(n * 0.7)).translate(x, y, z);
export const kegel = (r, h, y, x = 0, z = 0, n = 8) => new THREE.ConeGeometry(r, h, n).translate(x, y, z);

function verwackelt(geo, staerke, saat) {
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    // gleiche Ecke, gleicher Versatz: so reißt das Netz nicht auf
    const f = a => 1 + staerke * rauschen(p.getX(i) * 1.7 + a + saat, p.getY(i) * 1.7 + p.getZ(i) * 2.3 + a);
    p.setXYZ(i, p.getX(i) * f(1), p.getY(i) * f(5), p.getZ(i) * f(9));
  }
  geo.computeVertexNormals();
  return geo;
}
export const klumpen = (r, x, y, z, saat) => verwackelt(new THREE.IcosahedronGeometry(r, 1), 0.25, saat).translate(x, y, z);
const rund = n => Array.from({ length: n }, (_, i) => i * 2 * Math.PI / n);
/** Blatt, das von der Mitte schräg nach außen hängt. */
const blatt = (l, b, neig, a, y) => new THREE.ConeGeometry(b, l, 4).scale(1, 1, 0.22).translate(0, l / 2, 0).rotateX(neig).rotateY(a).translate(0, y, 0);

/** Form → Funktion(Farbe) → Teile für verschmelze(). Fuß bei y = 0. */
export const FORMEN = {
  tanne: () => [[rohr(0.25, 0.35, 1.6, 0, 0.6, 0, 6), '#6d4a2c'], [kegel(2.1, 3.2, 2.7), '#2c6e3a'], [kegel(1.65, 2.8, 4.3), '#337a41'], [kegel(1.1, 2.4, 5.8), '#3d8a4a']],
  schneetanne: () => [[rohr(0.25, 0.35, 1.6, 0, 0.6, 0, 6), '#5d4028'], ...[[2.1, 3.2, 2.7], [1.65, 2.8, 4.3], [1.1, 2.4, 5.8]].flatMap(([r, h, y]) => [[kegel(r, h, y), '#2f6b52'], [kegel(r * 0.72, h * 0.72, y + h * 0.2), '#f4f9fd']])],
  laub: () => [[rohr(0.28, 0.42, 3, 0, 1.2, 0, 6), '#7a5635'], [klumpen(1.9, 0, 4.1, 0, 1), '#5da534'], [klumpen(1.3, 1.2, 3.4, 0.5, 2), '#549a30'], [klumpen(1.25, -1, 3.5, -0.7, 3), '#69b23d']],
  busch: () => [[klumpen(0.9, 0, 0.45, 0, 4), '#4f9434'], [klumpen(0.65, 0.8, 0.3, 0.2, 5), '#5ca23a']],
  stein: (f = '#99958c') => [[verwackelt(new THREE.DodecahedronGeometry(1, 0), 0.4, 8).scale(1.2, 0.8, 1).translate(0, 0.35, 0), f]],
  blume: () => [[box(0.05, 0.5, 0.05, 0, 0.25, 0), '#4d8f2f'], [new THREE.OctahedronGeometry(0.17).translate(0, 0.55, 0), '#ffffff'], [box(0.05, 0.4, 0.05, 0.4, 0.2, 0.3), '#4d8f2f'], [new THREE.OctahedronGeometry(0.15).translate(0.4, 0.45, 0.3), '#ffd84a'], [box(0.05, 0.45, 0.05, -0.3, 0.2, 0.35), '#4d8f2f'], [new THREE.OctahedronGeometry(0.16).translate(-0.3, 0.5, 0.35), '#ff7a9c']],
  pfosten: () => [[box(0.18, 1, 0.12, 0, 0.5, 0), '#fafafa'], [box(0.19, 0.2, 0.13, 0, 0.78, 0), '#222222'], [box(0.08, 0.1, 0.15, 0, 0.78, 0), '#ff7a1a']],
  // Stadt
  laterne: () => [[rohr(0.07, 0.12, 5, 0, 2.5, 0, 6), '#3b4148'], [box(1.6, 0.1, 0.12, 0.7, 5, 0), '#3b4148'], [box(0.7, 0.14, 0.3, 1.4, 4.92, 0), '#fff3b8']],
  kiste: (f = '#d98a2b') => [[box(1.2, 1.1, 1.2, 0, 0.55, 0), f], [box(1.24, 0.12, 1.24, 0, 0.9, 0), '#3b4148']],
  // Weltraum
  kristall: (f = '#38e0ff') => [[1, 0, 0, 0, 2.6], [0.6, 0.8, 0.3, -0.45, 1.6], [0.55, -0.7, -0.3, 0.5, 1.4]].map(([r, x, z, k, h]) => [new THREE.OctahedronGeometry(r * 0.7).scale(0.8, h / r / 0.7, 0.8).translate(0, h * 0.6, 0).rotateZ(k).translate(x, 0, z), f]),
  alienpflanze: (f = '#6ff05a') => [[rohr(0.1, 0.2, 2.2, 0, 1.1, 0, 6), '#7a52c8'], [kugel(0.6, 0, 2.5, 0), f], [kugel(0.26, 0, 2.55, 0.48), '#ffffff'], [kugel(0.13, 0, 2.57, 0.68), '#1c1433'], [rohr(0.06, 0.1, 1.2, 0.6, 0.6, 0, 5), '#7a52c8'], [kugel(0.3, 0.6, 1.35, 0, 8), f]],
  leuchte: (f = '#3cf0ff') => [[rohr(0.09, 0.14, 1.1, 0, 0.55, 0, 6), '#e8ebf5'], [kugel(0.26, 0, 1.25, 0, 8), f]],
  // Wüste
  kaktus: (f = '#4f9a4a') => [[new THREE.CapsuleGeometry(0.42, 2.8, 4, 9).translate(0, 1.6, 0), f], ...[[1, 1.5], [-1, 2]].flatMap(([s, y]) => [[new THREE.CapsuleGeometry(0.24, 0.7, 3, 7).rotateZ(Math.PI / 2).translate(s * 0.6, y, 0), f], [new THREE.CapsuleGeometry(0.24, 0.8, 3, 7).translate(s * 1, y + 0.5, 0), f]]), [kugel(0.16, 0, 3.5, 0, 6), '#ff7ab8']],
  palme: () => [...[0, 1, 2, 3, 4].map(i => [rohr(0.2, 0.27, 1.15, 0.02 * i * i * 1.6, 0.5 + i, 0, 7), i % 2 ? '#8f6a42' : '#a07a4e']), ...rund(8).map((a, i) => [blatt(2.7, 0.5, i % 2 ? 1.95 : 1.45, a, 5).translate(0.5, 0, 0), i % 2 ? '#3f8f3a' : '#55a83f']), [kugel(0.2, 0.3, 4.75, 0.2, 6), '#7a4b26'], [kugel(0.2, 0.7, 4.75, -0.2, 6), '#7a4b26']],
  duerr: () => [0.2, 1.4, 2.7, 3.9, 5].map((a, i) => [rohr(0.02, 0.06, 1.3, 0, 0.65, 0, 4).rotateZ(0.35 + i * 0.09).rotateY(a), '#9a7440']),
  // Winter
  schneemann: () => [[kugel(0.75, 0, 0.6, 0), '#ffffff'], [kugel(0.55, 0, 1.6, 0), '#ffffff'], [kugel(0.4, 0, 2.4, 0), '#ffffff'], [kegel(0.09, 0.5, 0, 0, 0, 6).rotateX(Math.PI / 2).translate(0, 2.4, 0.55), '#ff8a1e'], [rohr(0.3, 0.3, 0.45, 0, 2.95, 0, 10), '#23272e'], [rohr(0.48, 0.48, 0.06, 0, 2.74, 0, 10), '#23272e'], ...[-0.14, 0.14].map(x => [kugel(0.06, x, 2.52, 0.36, 5), '#23272e']), [new THREE.TorusGeometry(0.4, 0.1, 6, 12).rotateX(Math.PI / 2).translate(0, 2.08, 0), '#d8322c'], ...[1, -1].map(s => [rohr(0.03, 0.04, 0.9, 0, 0.45, 0, 4).rotateZ(-s * 1.1).translate(s * 0.45, 1.7, 0), '#6d4a2c'])],
  schneehaufen: () => [[kugel(1, 0, 0, 0, 8).scale(1.3, 0.45, 1), '#ffffff'], [kugel(0.6, 0.9, 0, 0.3, 7).scale(1.2, 0.5, 1), '#f1f7fc']],
  // Achterbahn
  luftballons: (f = '#ff4f6b') => [[box(0.4, 0.3, 0.4, 0, 0.15, 0), '#8a5a34'], ...[[0, 3.4, 0, f], [0.6, 2.8, 0.2, '#ffffff'], [-0.5, 2.7, -0.3, f]].flatMap(([x, y, z, c]) => [[kugel(0.48, x, y, z, 9).scale(1, 1.05, 1), c], [box(0.025, y - 0.5, 0.025, x / 2, y / 2, z / 2), '#ffffff']])],
  fahne: (f = '#ff4f6b') => [[rohr(0.05, 0.07, 3, 0, 1.5, 0, 6), '#ffffff'], [new THREE.ConeGeometry(0.42, 1.2, 3).scale(1, 1, 0.12).rotateZ(-Math.PI / 2).translate(0.62, 2.6, 0), f]],
  // Wolkenland
  ballen: (f = '#ffffff') => [[klumpen(1.5, 0, 0.8, 0, 1), f], [klumpen(1.1, 1.5, 0.5, 0.3, 2), f], [klumpen(1.15, -1.4, 0.5, -0.2, 3), f], [klumpen(0.8, 0.4, 0.4, 1.2, 4), f]],
  // Unter Wasser
  koralle: (f = '#ff6f61') => rund(7).flatMap((a, i) => { const n = 0.25 + (i % 3) * 0.22, h = 1.5 + (i % 2) * 0.7; return [[rohr(0.12, 0.2, h, 0, h / 2, 0, 6).rotateX(n).rotateY(a), f], [kugel(0.2, 0, h, 0, 6).rotateX(n).rotateY(a), f], [rohr(0.08, 0.12, 0.8, 0, 0.4, 0, 5).rotateX(0.9).translate(0, h * 0.55, 0).rotateX(n).rotateY(a), f]]; }),
  seegras: (f = '#2f9a58') => rund(6).map((a, i) => [new THREE.ConeGeometry(0.16, 2 + (i % 3) * 0.7, 4).scale(1, 1, 0.3).translate(0, 1 + (i % 3) * 0.35, 0).rotateX(0.12 + (i % 2) * 0.14).rotateY(a).translate(Math.sin(a) * 0.3, 0, Math.cos(a) * 0.3), f]),
  anemone: (f = '#ff7ab8') => [[rohr(0.45, 0.6, 0.7, 0, 0.35, 0, 9), '#f4e4d0'], ...rund(10).map((a, i) => [new THREE.CapsuleGeometry(0.08, 0.7, 2, 5).translate(0, 0.45, 0).rotateX(0.35 + (i % 2) * 0.4).rotateY(a).translate(0, 0.65, 0), f])],
  // Dinoland
  farn: () => rund(8).map((a, i) => [blatt(1.7, 0.3, 0.6 + (i % 2) * 0.45, a, 0.05), i % 2 ? '#4f9a35' : '#3d8230']),
  ei: (f = '#f3ead2') => [[kugel(0.6, 0, 0.68, 0, 12).scale(1, 1.3, 1), f], ...[[0.4, 1.1, 0.35], [-0.35, 0.7, 0.45], [0, 1.3, -0.35], [0.5, 0.6, -0.2]].map(([x, y, z]) => [kugel(0.14, x, y, z, 6), '#8a9a5a']), [new THREE.TorusGeometry(0.75, 0.2, 5, 10).rotateX(Math.PI / 2).translate(0, 0.12, 0), '#9a7440']],
  // Kinderzimmer
  klotz: (f = '#e5382f') => [[box(1.6, 1.6, 1.6, 0, 0.8, 0), f], ...[0, 1, 2, 3].map(i => [box(1.1, 1.1, 0.06, 0, 0, 0.8).rotateY(i * Math.PI / 2).translate(0, 0.8, 0), '#fff4dc']), ...[0, 1, 2, 3].map(i => [kugel(0.34, 0, 0, 0, 9).scale(1, 1, 0.2).translate(0, 0, 0.82).rotateY(i * Math.PI / 2).translate(0, 0.8, 0), f])],
  buntstift: (f = '#e5382f') => [[rohr(0.42, 0.42, 5, 0, 2.5, 0, 6), f], [rohr(0.43, 0.43, 0.3, 0, 0.7, 0, 6), '#ffffff'], [kegel(0.42, 1.1, 5.55, 0, 0, 6), '#f0cf9c'], [kegel(0.15, 0.4, 5.93, 0, 0, 6), f]],
  murmel: (f = '#38b6ff') => [[kugel(0.9, 0, 0.85, 0, 16), f], [new THREE.TorusGeometry(0.88, 0.08, 6, 24).rotateX(0.6).translate(0, 0.85, 0), '#ffffff'], [new THREE.TorusGeometry(0.88, 0.05, 6, 24).rotateX(1.1).rotateY(0.8).translate(0, 0.85, 0), '#ffe04a']],
  spielkegel: () => [[kugel(0.55, 0, 0.9, 0, 12).scale(1, 1.25, 1), '#ffffff'], [rohr(0.22, 0.42, 1, 0, 2, 0, 12), '#ffffff'], [kugel(0.33, 0, 2.7, 0, 12), '#ffffff'], [rohr(0.28, 0.31, 0.2, 0, 2.15, 0, 12), '#e5382f'], [rohr(0.33, 0.36, 0.2, 0, 1.8, 0, 12), '#e5382f']],
  // Spukland
  kahlbaum: () => [[rohr(0.2, 0.5, 4, 0, 1.8, 0, 7), '#4a3c4e'], ...rund(6).map((a, i) => [rohr(0.05, 0.16, 2.2, 0, 1.1, 0, 5).rotateX(0.7 + (i % 2) * 0.35).rotateY(a).translate(0, 2.4 + i * 0.28, 0), '#4a3c4e']), ...rund(4).map(a => [rohr(0.03, 0.08, 1.2, 0, 0.6, 0, 4).rotateX(0.2).translate(0, 1.6, 1).rotateY(a + 0.4).translate(0, 2.6, 0), '#594a5e'])],
  kuerbis: () => [...rund(7).map(a => [kugel(0.55, 0, 0, 0, 9).scale(0.8, 1.15, 0.9).translate(0, 0.6, 0.42).rotateY(a), '#ff8a1e']), [rohr(0.08, 0.13, 0.5, 0, 1.35, 0, 6), '#4d7a2f'], ...[-0.28, 0.28].map(x => [kegel(0.17, 0.3, 0, 0, 0, 3).scale(1, 1, 0.5).translate(x, 0.85, 0.88), '#fff27a']), [box(0.7, 0.14, 0.12, 0, 0.45, 0.93), '#fff27a'], [box(0.12, 0.13, 0.14, 0.12, 0.5, 0.94), '#ff8a1e']],
  grabstein: (f = '#9a98ac') => [[box(1.2, 1.3, 0.3, 0, 0.6, 0), f], [rohr(0.6, 0.6, 0.3, 0, 0, 0, 16).rotateX(Math.PI / 2).translate(0, 1.25, 0), f], [box(1.5, 0.25, 0.6, 0, 0.1, 0), '#6d6a80'], [box(0.12, 0.7, 0.05, 0, 1.1, 0.17), '#6d6a80'], [box(0.45, 0.12, 0.05, 0, 1.2, 0.17), '#6d6a80']],
  leuchtpilz: (f = '#6fe0ff') => [[rohr(0.1, 0.15, 0.8, 0, 0.4, 0, 7), '#f1ead8'], [new THREE.SphereGeometry(0.5, 12, 6, 0, 7, 0, Math.PI / 2).translate(0, 0.7, 0), f], [rohr(0.07, 0.1, 0.5, 0.5, 0.25, 0.2, 6), '#f1ead8'], [new THREE.SphereGeometry(0.3, 10, 5, 0, 7, 0, Math.PI / 2).translate(0.5, 0.45, 0.2), f]],
  // Pirateninsel
  fass: (f = '#9a6436') => [[rohr(0.6, 0.72, 0.8, 0, 1.2, 0, 12), f], [rohr(0.72, 0.6, 0.8, 0, 0.4, 0, 12), f], ...[0.3, 1.3].map(y => [rohr(0.7, 0.7, 0.12, 0, y, 0, 12), '#4a4a52'])],
  truhe: () => [[box(1.8, 0.9, 1.1, 0, 0.45, 0), '#8a5226'], [rohr(0.55, 0.55, 1.8, 0, 0, 0, 14).rotateZ(Math.PI / 2).translate(0, 0.9, 0), '#a0622e'], ...[-0.65, 0.65].map(x => [box(0.16, 1, 1.16, x, 0.5, 0), '#ffcf3a']), [box(0.4, 0.4, 0.12, 0, 0.85, 0.58), '#ffcf3a'], ...[[1.2, 0.6], [1.4, 0.1], [-1.2, 0.5]].map(([x, z]) => [rohr(0.17, 0.17, 0.07, x, 0.12, z, 8), '#ffcf3a'])],
  // Bonbonland
  lutscher: (f = '#ff5a8a') => [[rohr(0.09, 0.09, 3.2, 0, 1.6, 0, 6), '#ffffff'], ...[[1.25, 0.34, f], [0.95, 0.38, '#ffffff'], [0.65, 0.42, f], [0.32, 0.46, '#ffffff']].map(([r, d, c]) => [new THREE.CylinderGeometry(r, r, d, 18).rotateX(Math.PI / 2).translate(0, 4.1, 0), c])],
  zuckerstange: () => [...Array.from({ length: 8 }, (_, i) => [rohr(0.2, 0.2, 0.45, 0, 0.22 + i * 0.45, 0, 9), i % 2 ? '#e8324c' : '#ffffff']), ...Array.from({ length: 6 }, (_, i) => { const a = Math.PI - (i + 0.5) * Math.PI / 5; return [rohr(0.2, 0.2, 0.5, 0, 0, 0, 9).rotateZ(a - Math.PI).translate(0.7 + Math.cos(a) * 0.7, 3.6 + Math.sin(a) * 0.7, 0), i % 2 ? '#e8324c' : '#ffffff']; })],
  gummi: (f = '#ff5a6e') => [[new THREE.SphereGeometry(1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2).scale(1, 1.25, 1), f], ...rund(9).map((a, i) => [box(0.09, 0.09, 0.09, Math.sin(a) * 0.86, 0.45 + (i % 3) * 0.2, Math.cos(a) * 0.86), '#ffffff'])],
};

// Muster je Form: [erster Teil (meist der Stamm), alle übrigen]
const HAUT = { tanne: ['rinde', 'nadeln'], schneetanne: ['rinde', 'nadeln'], laub: ['rinde', 'laub'], busch: ['laub', 'laub'], stein: ['fels'], kiste: ['bretter'], klotz: ['bretter'], kahlbaum: ['rinde', 'rinde'], palme: ['rinde', 'rinde'], fass: ['bretter', 'bretter'], truhe: ['bretter', 'bretter'], grabstein: ['stein', 'putz'], kaktus: ['rinde', 'rinde'], koralle: ['lehm', 'lehm'], schneehaufen: ['schnee', 'schnee'], schneemann: ['schnee'], ballen: ['schnee', 'schnee'] };
/** Pflanze oder Gegenstand aus FORMEN mit passender Oberfläche. */
export const gestalt = (form, farbe) => verschmelze(FORMEN[form](farbe).map(([g, f, m], i) => [g, f, m ?? HAUT[form]?.[Math.min(i, 1)]]));

/** Gleiche Körper vielfach zeichnen; in Kacheln, damit alles außerhalb des Bildes wegfällt. */
export function instanzen(szene, geo, plaetze, schatten = true) {
  const kacheln = Map.groupBy ? Map.groupBy(plaetze, p => Math.floor(p.x / 220) * 100 + Math.floor(p.z / 220)) : new Map([[0, plaetze]]), stoff = eckig();
  for (const liste of kacheln.values()) if (liste.length) kachel(szene, geo, stoff, liste).castShadow = schatten;
}
export function kachel(szene, geo, stoff, plaetze) {
  const m = new THREE.InstancedMesh(geo, stoff, plaetze.length), d = new THREE.Object3D(), c = new THREE.Color();
  plaetze.forEach((p, i) => {
    d.position.set(p.x, p.y, p.z); d.rotation.set(0, p.w ?? 0, 0); d.scale.setScalar(p.s ?? 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    m.setColorAt(i, c.setScalar(p.hell ?? 1));
    if (p.hoch) Object.assign(p, { netz: m, nr: i });             // Bäume, siehe baeume.js
  });
  m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); szene.add(m);
  return m;
}

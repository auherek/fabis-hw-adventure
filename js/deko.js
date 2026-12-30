// Große und bewegte Schaustücke der Welten sowie Schnee, Blasen und Konfetti.
import * as THREE from '../lib/three.module.js';
import { SEE, MEER, bodenHoehe, abstandStrasse, zufall } from './gelaende.js';
import { TOR } from './bahn.js';
import { abstandRunde } from './luft.js';
import { verschmelze, eckig, box, rohr, kugel, kegel, klumpen } from './formen.js';

/** Gleiche Körper, die in weiten Kreisen fliegen oder schwimmen. geo zeigt mit der Nase nach +z. */
function kreisler(szene, geo, { n, hoch, gross = [1, 1], tempo = 6, saat = 3, schwarm = 1, wippen = 0.6, bogen = [25, 90], drehen = 0, schatten = true }) {
  const m = new THREE.InstancedMesh(geo, eckig(false), n), r = zufall(saat), h = new THREE.Object3D(); m.frustumCulled = false; m.castShadow = schatten; szene.add(m);
  let g;
  const wesen = Array.from({ length: n }, (_, i) => {
    if (i % schwarm === 0) g = { x: (r() - 0.5) * 760, z: (r() - 0.5) * 760, R: bogen[0] + r() * (bogen[1] - bogen[0]), a: r() * 7, y: hoch[0] + r() * (hoch[1] - hoch[0]), t: r() > 0.5 ? 1 : -1 };
    const eng = schwarm > 1 ? 1 : 0;
    return { ...g, R: g.R + eng * (r() - 0.5) * 7, a: g.a + eng * r() * 9 / g.R, dy: eng * (r() - 0.5) * 4, s: gross[0] + r() * (gross[1] - gross[0]), p: r() * 7 };
  });
  // Höhe über dem höchsten Boden der Kreisbahn, damit niemand durch Hügel fliegt
  for (const w of wesen) { w.boden = -99; for (let a = 0; a < 6.3; a += 0.3) w.boden = Math.max(w.boden, bodenHoehe(w.x + Math.sin(a) * w.R, w.z + Math.cos(a) * w.R)); }
  return (dt, zeit) => {
    wesen.forEach((w, i) => {
      const a = w.a + w.t * zeit * tempo / w.R;
      h.position.set(w.x + Math.sin(a) * w.R, w.boden + w.y + w.dy + Math.sin(zeit * 0.8 + w.p) * wippen, w.z + Math.cos(a) * w.R);
      h.rotation.set(0, drehen ? zeit * drehen : a + w.t * Math.PI / 2 + Math.sin(zeit * 5 + w.p) * 0.08, drehen ? 0 : w.t * -0.12); h.scale.setScalar(w.s); h.updateMatrix(); m.setMatrixAt(i, h.matrix);
    });
    m.instanceMatrix.needsUpdate = true;
  };
}
const ellipse = (rx, ry, rz, x = 0, y = 0, z = 0, n = 12) => kugel(1, 0, 0, 0, n).scale(rx, ry, rz).translate(x, y, z);

/** Freie Stelle für etwas Großes: weg von Straßen, See, Himmelsrunde und Gebäuden. */
function platz(r, radius, belegt, frei, { weit = [70, 460], runde = false } = {}) {
  for (let v = 0; v < 4000; v++) {
    const a = r() * 6.3, R = weit[0] + r() * (weit[1] - weit[0]), x = Math.sin(a) * R, z = Math.cos(a) * R;
    if (abstandStrasse(x, z) < radius + 4 || !frei(x, z, radius) || belegt.some(b => Math.hypot(b.x - x, b.z - z) < b.r + radius + 2) || (runde && abstandRunde(x, z) < radius + 10)) continue;
    belegt.push({ x, z, r: radius, deko: true });
    let tief = bodenHoehe(x, z); for (let i = 0; i < 8; i++) tief = Math.min(tief, bodenHoehe(x + Math.sin(i * 0.8) * radius * 0.8, z + Math.cos(i * 0.8) * radius * 0.8));
    return { x, z, y: tief };
  }
  return null;
}
/** Gibt allen Teilen dasselbe Muster, oder je Farbe ein anderes: { '#farbe': 'holz' }. */
const mit = (teile, muster) => teile.map(([g, f, m]) => [g, f, m ?? (typeof muster === 'string' ? muster : muster[f])]);
const netz = (szene, teile, p, w = 0, s = 1, flach = true, beidseitig = false) => {
  const m = new THREE.Mesh(verschmelze(teile), eckig(flach)); if (beidseitig) m.material.side = THREE.DoubleSide; m.position.set(p.x, p.y, p.z); m.rotation.y = w; m.scale.setScalar(s); m.castShadow = m.receiveShadow = true; szene.add(m); return m;
};

const HOLZ = { '#7d5030': 'holz', '#5c3c28': 'holz', '#6d4a30': 'holz', '#fff6e0': 'stoff', '#2a2c38': 'stoff' };
/** Piratenschiff, Bug nach +z, Wasserlinie bei y = 0. */
const schiff = (holz, segel) => {
  const f = new THREE.Shape([[-2.6, -9], [2.6, -9], [3.4, -2], [3, 5], [0, 11], [-3, 5], [-3.4, -2]].map(([x, z]) => new THREE.Vector2(x, z))), rumpf = (h, y, g) => new THREE.ExtrudeGeometry(f, { depth: h, bevelEnabled: false }).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0))).scale(g, 1, g).translate(0, y + h, 0);
  const mast = (z, h) => [[rohr(0.2, 0.3, h, 0, h / 2 + 2, z, 8), '#8a6238'], ...[0.45, 0.8].map(k => [new THREE.CylinderGeometry(4.2, 4.2, h * 0.28, 10, 1, true, -0.8, 1.6).scale(k > 0.6 ? 0.75 : 1, 1, 0.45).translate(0, h * k + 2, z - 1), segel])];
  return [[rumpf(4.2, -1.2, 0.85), holz], [rumpf(1.6, 3, 1), holz], [rumpf(0.35, 4.4, 1.04), '#e0b03c'], [box(5.2, 2.4, 4, 0, 5.6, -6.8), holz], [box(5.6, 0.3, 4.4, 0, 6.9, -6.8), '#e0b03c'], ...mast(3, 13), ...mast(-2.5, 16), [box(2.4, 1.5, 0.08, 1.2, 17.6, -2.5), '#22242e'], [kugel(0.4, 1.2, 17.7, -2.42, 8).scale(1, 1, 1), '#ffffff'],
    ...[-5, -1.5, 2].flatMap(z => [1, -1].map(s => [rohr(0.25, 0.3, 1.4, 0, 0, 0, 8).rotateZ(Math.PI / 2).translate(s * 3.4, 2.3, z), '#22242e'])), [rohr(0.14, 0.22, 5, 0, 0, 0, 6).rotateX(1.15).translate(0, 4.8, 11.5), '#8a6238']];
};

const DEKO = {
  voegel: ({ szene }) => kreisler(szene, verschmelze([[ellipse(0.16, 0.15, 0.5), '#ffffff'], [box(1.1, 0.05, 0.3, 0.6, 0.12, 0).rotateZ(0.2), '#dfe6ec'], [box(1.1, 0.05, 0.3, -0.6, 0.12, 0).rotateZ(-0.2), '#dfe6ec'], [kegel(0.06, 0.25, 0).rotateX(Math.PI / 2).translate(0, 0, 0.58), '#ff9a2e']]), { n: 28, hoch: [16, 34], gross: [0.9, 1.5], tempo: 9, schwarm: 7 }),
  zeppelin: ({ szene }) => kreisler(szene, verschmelze([[ellipse(3, 3, 9), '#e8322c'], [ellipse(3.05, 1, 8.9), '#ffffff'], [box(1.6, 1.3, 4, 0, -3.4, 0.5), '#3b4148'], [box(0.3, 4.4, 2.4, 0, 0, -8), '#ffd23c'], [box(4.4, 0.3, 2.4, 0, 0, -8), '#ffd23c']]), { n: 2, hoch: [48, 60], tempo: 5, bogen: [80, 140], saat: 8 }),
  ufos: ({ szene }) => kreisler(szene, verschmelze([[ellipse(3, 0.6, 3), '#c9d0e0'], [ellipse(1.4, 1.2, 1.4, 0, 0.5), '#59f07a'], ...[0, 1, 2, 3, 4, 5, 6, 7].map(i => [kugel(0.24, Math.sin(i * 0.785) * 2.5, -0.25, Math.cos(i * 0.785) * 2.5, 6), i % 2 ? '#ffe04a' : '#ff5bd0'])]), { n: 7, hoch: [14, 34], tempo: 11, wippen: 2, saat: 5, drehen: 2.5 }),
  flugsaurier: ({ szene }) => kreisler(szene, verschmelze([[ellipse(0.35, 0.3, 1), '#a5603a'], ...[1, -1].map(s => [new THREE.ConeGeometry(0.9, 3.4, 3).scale(1, 1, 0.08).rotateX(Math.PI / 2).rotateY(s * 1.35).rotateZ(s * 0.12).translate(s * 1.8, 0.15, 0), '#c97f4a']), [kegel(0.22, 1.3, 0).rotateX(Math.PI / 2).translate(0, 0.25, 1.5), '#e8c07a'], [kegel(0.14, 0.9, 0).rotateX(-1.2).translate(0, 0.6, 0.7), '#a5603a']]), { n: 9, hoch: [16, 34], gross: [1, 2], tempo: 10, saat: 12 }),
  fische: ({ szene }) => {
    const fisch = (a, b) => verschmelze([[ellipse(0.22, 0.42, 0.75, 0, 0, 0, 8), a], [ellipse(0.235, 0.44, 0.16, 0, 0, 0.1, 8), b], [new THREE.ConeGeometry(0.4, 0.6, 4).scale(0.25, 1, 1).rotateX(Math.PI / 2).translate(0, 0, -0.9), a], [kugel(0.08, 0.17, 0.1, 0.5, 6), '#14263b'], [kugel(0.08, -0.17, 0.1, 0.5, 6), '#14263b']]);
    const l = [['#ff8a1e', '#ffffff', 4], ['#ffd23c', '#2d7be0', 15], ['#ff5a9a', '#ffe9a0', 21]].map(([a, b, saat]) => kreisler(szene, fisch(a, b), { n: 120, hoch: [2.5, 13], gross: [0.8, 2], tempo: 5, schwarm: 12, saat, bogen: [12, 45], schatten: false }));
    return (dt, zeit) => l.forEach(f => f(dt, zeit));
  },
  wale: ({ szene }) => kreisler(szene, verschmelze([[ellipse(2.3, 2.1, 6.5), '#3f6f9a'], [ellipse(2, 1.6, 5.8, 0, -0.8, 0.4), '#dfeaf0'], [ellipse(2.6, 0.25, 1.1, 0, 0.4, -7.6), '#3f6f9a'], ...[1, -1].flatMap(s => [[ellipse(1.7, 0.2, 0.8, s * 2.6, -1, 1.6), '#345d82'], [kugel(0.22, s * 2, 0.1, 4, 7), '#14263b']])]), { n: 4, hoch: [26, 38], tempo: 4, bogen: [70, 130], saat: 9 }),
  planeten: ({ kuppel }) => {
    const an = (geo, stoff, x, y, z) => { const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ roughness: 1, fog: false, ...stoff })); m.position.set(x, y, z); kuppel.add(m); return m; };
    const saturn = an(new THREE.SphereGeometry(105, 32, 20), { color: '#f0b866', emissive: '#5a3510' }, -560, 270, 800);
    const ring = new THREE.Mesh(new THREE.RingGeometry(140, 215, 64).rotateX(-1.2).rotateZ(0.3), new THREE.MeshBasicMaterial({ color: '#ffe2ae', side: THREE.DoubleSide, transparent: true, opacity: 0.75, fog: false })); saturn.add(ring);
    const erde = an(new THREE.IcosahedronGeometry(70, 4), { vertexColors: true, emissive: '#0a1c3a', emissiveIntensity: 0.6 }, 780, 250, 500), p = erde.geometry.attributes.position, col = [], c = new THREE.Color();
    for (let i = 0; i < p.count; i++) { const v = Math.sin(p.getX(i) / 19) + Math.sin(p.getY(i) / 15 + 2) + Math.sin(p.getZ(i) / 22 + 1); c.set(Math.abs(p.getY(i)) > 60 ? '#ffffff' : v > 0.7 ? '#58b04a' : '#2f7fe0'); col.push(c.r, c.g, c.b); }
    erde.geometry.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    an(new THREE.SphereGeometry(48, 24, 16), { color: '#ff7a6a', emissive: '#4a1420' }, 300, 520, -900);
    return dt => { saturn.rotation.y += dt * 0.01; erde.rotation.y += dt * 0.04; };
  },
  pyramiden: ({ szene, hindernisse, belegt, frei }) => {
    const r = zufall(31);
    for (const [R, h] of [[25, 32], [19, 25], [14, 18], [17, 22]]) {
      const p = platz(r, R, belegt, frei, { runde: h > 20 }); if (!p) continue;
      const w = r() * 3, teile = [], n = Math.round(h / 1.6);
      for (let i = 0; i < n; i++) { const b = R * 1.4 * (1 - i / n); teile.push([box(b, h / n + 0.02, b, 0, (i + 0.5) * h / n, 0), i > n - 3 ? '#fff0c0' : i % 2 ? '#dcae66' : '#e6bc78']); }
      teile.push([box(R * 1.4, 6, R * 1.4, 0, -3, 0), '#dcae66'], [box(3.4, 4.4, 0.6, 0, 2.2, R * 0.7), '#5a3d22']);
      netz(szene, mit(teile, 'stein'), p, w); hindernisse.dazu({ x: p.x, z: p.z, w, hx: R * 0.7, hz: R * 0.7, oben: p.y + h * 0.75 });
    }
  },
  kamele: ({ szene, hindernisse, belegt, frei }) => {
    const r = zufall(8), f = '#c08a4e', teile = [[ellipse(0.75, 0.7, 1.4, 0, 2, 0), f], [ellipse(0.4, 0.6, 0.45, 0, 2.7, 0.45), f], [ellipse(0.4, 0.6, 0.45, 0, 2.7, -0.55), f], [rohr(0.2, 0.3, 1.6, 0, 0.7, 0).rotateX(0.5).translate(0, 2, 1.2), f], [ellipse(0.26, 0.28, 0.5, 0, 3.4, 2.15), f], [box(1.55, 0.12, 0.7, 0, 2.45, -0.05), '#d8322c'], ...[[0.4, 0.9], [-0.4, 0.9], [0.4, -0.9], [-0.4, -0.9]].map(([x, z]) => [rohr(0.14, 0.11, 1.8, x, 0.85, z, 6), f])];
    for (let i = 0; i < 9; i++) { const p = platz(r, 2.5, belegt, frei, { weit: [40, 460] }); if (p) { netz(szene, teile, p, r() * 6, 1.1 + r() * 0.3, false); hindernisse.dazu({ x: p.x, z: p.z, r: 1.4, oben: p.y + 3 }); } }
  },
  dinos: ({ szene, hindernisse, belegt, frei }) => {
    const r = zufall(14), koepfe = [];
    for (let i = 0; i < 8; i++) {
      const p = platz(r, 6, belegt, frei, { weit: [50, 460] }); if (!p) continue;
      const f = ['#5f9a4a', '#4a86a8', '#b0703c', '#8a5aa8'][i % 4], w = r() * 6, s = 1 + r() * 0.7, stehend = i % 2 === 1;
      const g = netz(szene, stehend // T-Rex oder Langhals
        ? [[ellipse(1.1, 1.3, 2, 0, 3.4, 0), f], [ellipse(0.9, 0.9, 1.2, 0, 3, 0.7), '#f0dba8'], [kegel(0.8, 4.4, 0).rotateX(-1.75).translate(0, 3.2, -3.4), f], ...[1, -1].flatMap(v => [[rohr(0.55, 0.35, 2.4, v * 0.75, 1.2, -0.1), f], [box(0.7, 0.3, 1.2, v * 0.75, 0.15, 0.3), f], [rohr(0.12, 0.1, 0.8, 0, 0, 0, 6).rotateX(0.9).translate(v * 0.7, 3.6, 1.9), f]])]
        : [[ellipse(1.7, 1.6, 2.8, 0, 3.2, 0), f], [ellipse(1.4, 1, 2.3, 0, 2.6, 0.1), '#f0dba8'], [kegel(0.9, 6, 0).rotateX(-1.75).translate(0, 3, -5), f], ...[[1, 1.5], [-1, 1.5], [1, -1.5], [-1, -1.5]].map(([x, z]) => [rohr(0.5, 0.45, 2.8, x, 1.3, z), f])], p, w, s, false);
      const kopf = new THREE.Mesh(verschmelze(stehend
        ? [[ellipse(0.85, 0.75, 1.2, 0, 0.9, 0.7), f], [box(1.1, 0.16, 1.4, 0, 0.55, 1.1), '#ffffff'], [ellipse(0.7, 0.35, 1, 0, 0.25, 0.8), f], [rohr(0.7, 0.9, 1.4, 0, -0.1, 0), f], ...[1, -1].map(v => [kugel(0.17, v * 0.7, 1.3, 1, 7), '#14263b'])]
        : [[rohr(0.45, 0.85, 5, 0, 2.3, 0.9).rotateX(0.25), f], [ellipse(0.65, 0.55, 1, 0, 4.8, 2.6), f], ...[1, -1].map(v => [kugel(0.13, v * 0.5, 5, 2.9, 7), '#14263b'])]), eckig(false));
      kopf.position.set(0, stehend ? 4.4 : 3.8, stehend ? 1.2 : 1.8); kopf.castShadow = true; g.add(kopf); koepfe.push({ kopf, p: r() * 7 });
      hindernisse.dazu({ x: p.x, z: p.z, r: 2.4 * s, oben: p.y + 5 * s });
    }
    return (dt, zeit) => { for (const { kopf, p } of koepfe) { kopf.rotation.y = Math.sin(zeit * 0.7 + p) * 0.45; kopf.rotation.x = Math.sin(zeit * 1.1 + p) * 0.09; } };
  },
  vulkan: ({ szene, hindernisse, belegt, frei }) => {
    const r = zufall(4), R = 34, p = platz(r, R, belegt, frei, { runde: true, weit: [40, 460] }) ?? platz(r, R * 0.7, belegt, frei); if (!p) return;
    const s = belegt.at(-1).r / R, H = 40 * s, g = new THREE.CylinderGeometry(9 * s, R * s, H + 6, 18, 6, true).translate(0, H / 2 - 3, 0), a = g.attributes.position;
    for (let i = 0; i < a.count; i++) { const w = Math.atan2(a.getX(i), a.getZ(i)), k = 1 + 0.07 * Math.sin(w * 5) + 0.04 * Math.sin(w * 9 + a.getY(i)); a.setX(i, a.getX(i) * k); a.setZ(i, a.getZ(i) * k); }
    g.computeVertexNormals(); netz(szene, [[g, '#5a4036', 'fels']], p).material.side = THREE.DoubleSide;
    const glut = new THREE.MeshStandardMaterial({ color: '#e03204', emissive: '#ff3a00', emissiveIntensity: 0.45, roughness: 0.6 });
    const lava = new THREE.Mesh(new THREE.CircleGeometry(9.6 * s, 20).rotateX(-Math.PI / 2), glut); lava.position.set(p.x, p.y + H - 1.5, p.z); szene.add(lava);
    for (const w of [0.5, 2.4, 4.4]) { const m = new THREE.Mesh(new THREE.CylinderGeometry(1.1 * s, 2.6 * s, H * 0.75, 6).scale(1, 1, 0.35), glut); m.position.set(p.x + Math.sin(w) * 18.5 * s, p.y + H * 0.62, p.z + Math.cos(w) * 18.5 * s); m.rotation.set(-Math.atan2(25 * s, H + 6), w, 0, 'YXZ'); szene.add(m); }
    hindernisse.dazu({ x: p.x, z: p.z, r: R * s * 0.93, oben: p.y + H * 0.8 });
    const rauch = Array.from({ length: 12 }, (_, i) => { const m = new THREE.Mesh(klumpen(5 * s, 0, 0, 0, i), new THREE.MeshStandardMaterial({ color: '#6a5a55', transparent: true, opacity: 0.6, roughness: 1, depthWrite: false })); szene.add(m); return m; });
    return (dt, zeit) => rauch.forEach((m, i) => { const t = (zeit * 0.06 + i / 12) % 1; m.position.set(p.x + Math.sin(i * 2) * 3 + t * 30, p.y + H + t * 60, p.z + Math.cos(i * 3) * 3 + t * 12); m.scale.setScalar(0.5 + t * 2.4); m.material.opacity = 0.65 * Math.min(1, t * 8) * (1 - t); });
  },
  regenbogen: ({ szene }) => {
    for (const [x, z, w, R] of [[-40, 80, 0.5, 130], [120, -210, 1.9, 90]]) ['#ff4f5e', '#ff9a3c', '#ffe04a', '#6fdc6a', '#4fb0ff', '#9a6bff'].forEach((f, i) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(R - i * 3, 1.6, 6, 60, Math.PI), new THREE.MeshBasicMaterial({ color: f, transparent: true, opacity: 0.72 })); m.position.set(x, bodenHoehe(x, z) - 18, z); m.rotation.y = w; szene.add(m);
    });
  },
  gespenster: ({ szene }) => kreisler(szene, verschmelze([[ellipse(0.8, 0.9, 0.8, 0, 0.6, 0, 14), '#f4f2ff'], [rohr(0.8, 1.05, 1.5, 0, -0.2, 0, 14), '#f4f2ff'], ...[0, 1, 2, 3, 4, 5].map(i => [kugel(0.36, Math.sin(i * 1.047) * 0.72, -0.95, Math.cos(i * 1.047) * 0.72, 8), '#f4f2ff']), ...[1, -1].flatMap(s => [[ellipse(0.13, 0.2, 0.1, s * 0.28, 0.75, 0.72), '#1a1438'], [ellipse(0.42, 0.2, 0.2, s * 0.95, 0.1, 0.4), '#f4f2ff']]), [ellipse(0.17, 0.22, 0.1, 0, 0.3, 0.83), '#1a1438']]), { n: 26, hoch: [2.5, 11], gross: [0.9, 2], tempo: 4, wippen: 1.3, saat: 31, bogen: [12, 50], schatten: false }),
  fledermaeuse: ({ szene }) => kreisler(szene, verschmelze([[ellipse(0.2, 0.2, 0.36), '#2a2044'], ...[1, -1].flatMap(s => [[new THREE.ConeGeometry(0.42, 1.3, 3).scale(1, 1, 0.08).rotateX(Math.PI / 2).rotateY(s * 1.4).rotateZ(s * 0.3).translate(s * 0.7, 0.15, 0), '#3a2c5c'], [kegel(0.07, 0.2, 0.25, s * 0.1, 0.2, 5), '#2a2044']])]), { n: 40, hoch: [7, 24], gross: [0.9, 1.8], tempo: 12, schwarm: 8, saat: 17, wippen: 1.4, bogen: [15, 60], schatten: false }),
  mond: ({ kuppel }) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(85, 32, 20), new THREE.MeshBasicMaterial({ color: '#fff4cf', fog: false })); m.position.set(620, 480, 850); kuppel.add(m);
    for (const [x, y, r] of [[-30, 25, 16], [24, -8, 22], [-12, -38, 11]]) { const f = new THREE.Mesh(new THREE.CircleGeometry(r, 20), new THREE.MeshBasicMaterial({ color: '#ead9a4', fog: false })); const n = new THREE.Vector3(-620, -480, -850).normalize(), q = new THREE.Vector3(x, y, 0).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n)); f.position.copy(q.addScaledVector(n, 86).add(m.position)); f.lookAt(0, 0, 0); kuppel.add(f); }
  },
  zimmer: ({ szene }) => {
    // Vier Wände mit Tapete, Fenster, Tür und Regal; das Land ist der Spielteppich
    const H = 440, B = 1196, wand = nr => {
      const c = document.createElement('canvas'); c.width = 1024; c.height = 378; const k = c.getContext('2d'), kasten = (f, x, y, b, h) => { k.fillStyle = f; k.fillRect(x, y, b, h); };
      for (let i = 0; i < 16; i++) kasten(i % 2 ? '#ffdf9e' : '#ffe9bd', i * 64, 0, 64, 378);
      const r = zufall(nr + 4); k.fillStyle = '#ffb65c'; for (let i = 0; i < 40; i++) { const x = r() * 1024, y = r() * 300; k.beginPath(); for (let j = 0; j < 10; j++) { const a = j * 0.628, d = j % 2 ? 4 : 9; k.lineTo(x + Math.sin(a) * d, y + Math.cos(a) * d); } k.fill(); }
      if (nr === 0) for (const x of [180, 600]) { kasten('#ffffff', x, 50, 250, 210); kasten('#8fd0ff', x + 12, 62, 226, 186); k.fillStyle = '#ffffff'; for (const [a, b, d] of [[70, 120, 22], [100, 112, 28], [130, 124, 20]]) { k.beginPath(); k.arc(x + a, b, d, 0, 7); k.fill(); } kasten('#ffffff', x + 120, 50, 10, 210); kasten('#ffffff', x, 150, 250, 10); kasten('#ff7a5a', x - 40, 36, 60, 260); kasten('#ff7a5a', x + 230, 36, 60, 260); }
      if (nr === 1) { kasten('#ffffff', 400, 40, 220, 338); kasten('#c98b52', 414, 54, 192, 324); kasten('#b67a44', 434, 76, 152, 110); kasten('#b67a44', 434, 210, 152, 130); k.fillStyle = '#ffd23c'; k.beginPath(); k.arc(588, 222, 9, 0, 7); k.fill(); }
      if (nr === 2) for (const y of [120, 220]) { kasten('#b67a44', 160, y, 700, 12); for (let x = 175, i = 0; x < 830; i++) { const b = 14 + r() * 22, h = 40 + r() * 36; kasten(['#e5382f', '#2d7be0', '#3bab54', '#ffb01e', '#8a5cf0'][i % 5], x, y - h, b, h); x += b + (i % 7 === 6 ? 50 : 3); } }
      if (nr === 3) for (const [x, f, g] of [[130, '#7ed957', '#e5382f'], [430, '#8fd0ff', '#ffb01e'], [730, '#ffb3d1', '#2d7be0']]) { kasten('#a86f3e', x, 70, 180, 150); kasten(f, x + 10, 80, 160, 130); k.fillStyle = g; k.fillRect(x + 40, 140, 100, 34); k.fillRect(x + 62, 116, 54, 26); k.fillStyle = '#23272e'; for (const a of [62, 118]) { k.beginPath(); k.arc(x + a, 176, 13, 0, 7); k.fill(); } }
      kasten('#ffffff', 0, 352, 1024, 26);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
    };
    for (let i = 0; i < 4; i++) { const w = i * Math.PI / 2, m = new THREE.Mesh(new THREE.PlaneGeometry(B, H), new THREE.MeshBasicMaterial({ map: wand(i), fog: false })); m.position.set(Math.sin(w) * B / 2, H / 2 - 22, Math.cos(w) * B / 2); m.rotation.y = w + Math.PI; szene.add(m); }
    netz(szene, [[rohr(0.8, 0.8, 90, 0, 50, 0), '#ffffff'], [kegel(46, 40, 0, 0, 0, 24), '#ff8a5a'], [kugel(15, 0, -20, 0, 16), '#fff6c8']], { x: 0, y: 240, z: 0 }).castShadow = false;
  },
  teddys: ({ szene, hindernisse, belegt, frei }) => {
    const r = zufall(23);
    for (const f of ['#b9793f', '#d9a05c', '#8a5a34', '#e6a9b8', '#c08a54']) {
      const p = platz(r, 9, belegt, frei, { runde: true }) ; if (!p) continue;
      const hell = '#f3dcb4';
      netz(szene, mit([[ellipse(5, 6, 4.4, 0, 5.5, 0, 18), f], [ellipse(3.4, 4.2, 1.4, 0, 5.3, 3.4, 16), hell], [ellipse(4, 3.7, 3.6, 0, 13.6, 0.3, 18), f], [ellipse(1.8, 1.4, 1.3, 0, 12.7, 3.5, 12), hell], [ellipse(0.6, 0.45, 0.4, 0, 13.3, 4.7), '#2a1c14'],
        ...[1, -1].flatMap(s => [[ellipse(1.5, 1.5, 0.8, s * 3.1, 16.8, 0.2, 12), f], [ellipse(0.9, 0.9, 0.5, s * 3.1, 16.8, 0.75, 10), hell], [ellipse(0.45, 0.5, 0.3, s * 1.4, 14.4, 3.6), '#2a1c14'], [ellipse(1.5, 3.3, 1.6, 0, 0, 0, 12).rotateZ(s * 0.6).translate(s * 5.4, 7.4, 1), f], [ellipse(2, 1.9, 3.6, s * 3, 1.7, 4, 12), f], [ellipse(1.3, 1.3, 0.5, s * 3, 1.9, 7.4, 12), hell]])], { [f]: 'stoff', [hell]: 'stoff' }), p, r() * 6, 1, false);
      hindernisse.dazu({ x: p.x, z: p.z, r: 7, oben: p.y + 16 });
    }
  },
  kloetze: ({ szene, hindernisse, belegt, frei }) => {
    const r = zufall(41), F = ['#e5382f', '#2d7be0', '#3bab54', '#ffb01e', '#8a5cf0'];
    for (let n = 0; n < 9; n++) {
      const p = platz(r, 6, belegt, frei, { runde: true }); if (!p) continue;
      const w = r() * 3, teile = []; let i = n;
      for (const [x, y, d] of [[-3.1, 2.6, 0.1], [3.1, 2.6, -0.15], [0, 8, 0.2], ...(n % 2 ? [[0.3, 13.4, -0.1]] : [])]) { const f = F[i++ % 5]; teile.push([box(5.4, 5.4, 5.4, 0, 0, 0).rotateY(d).translate(x, y, 0), f], ...[0, 1, 2, 3].map(k => [box(3.6, 3.6, 0.2, 0, 0, 2.72).rotateY(k * Math.PI / 2 + d).translate(x, y, 0), '#fff4dc']), ...[0, 1, 2, 3].map(k => [ellipse(1.1, 1.1, 0.2, 0, 0, 2.8, 10).rotateY(k * Math.PI / 2 + d).translate(x, y, 0), f])); }
      netz(szene, mit(teile, 'bretter'), p, w); hindernisse.dazu({ x: p.x, z: p.z, w, hx: 5.8, hz: 2.8, oben: p.y + 9 });
    }
  },
  piratenschiffe: ({ szene }) => {
    const l = [0, 1, 2, 3].map(i => ({ m: netz(szene, mit(schiff(i % 2 ? '#7d5030' : '#5c3c28', i % 2 ? '#fff6e0' : '#2a2c38'), HOLZ), { x: 0, y: 0, z: 0 }, 0, 2.2, false, true), a: i * 1.6, R: 500 + (i % 2) * 40 }));
    return (dt, zeit) => l.forEach(({ m, a, R }, i) => { const w = a + zeit * 0.008; m.position.set(Math.sin(w) * R, MEER.y + 0.5 + Math.sin(zeit * 0.7 + i) * 0.7, Math.cos(w) * R); m.rotation.set(Math.sin(zeit * 0.5 + i) * 0.03, w + Math.PI / 2, Math.sin(zeit * 0.6 + i * 2) * 0.05); });
  },
  wrack: ({ szene, hindernisse, belegt, frei }) => {
    const p = platz(zufall(19), 14, belegt, frei, { runde: true }); if (!p) return;
    const m = netz(szene, mit(schiff('#6d4a30', '#fff6e0'), HOLZ), p, 0.7, 1.15, false, true); m.rotation.z = 0.16; m.position.y += 1; hindernisse.dazu({ x: p.x, z: p.z, w: 0.7, hx: 4.6, hz: 11.5, oben: p.y + 7 });
  },
  achterbahn: ({ szene, hindernisse, belegt, bahn }) => {
    const { runde } = bahn, T = runde.lagen.length, v = a => new THREE.Vector3(...a), hilf = new THREE.Object3D(), matrix = new THREE.Matrix4();
    const auffahrt = bahn.lagen.slice(0, Math.ceil(bahn.rauf / bahn.takt) + 1), abfahrt = bahn.lagen.slice(Math.floor(bahn.runter / bahn.takt));
    // Freie Fläche vor dem Tor, unter dem tiefen Teil der Rampen und hinter der Landung
    const s = Math.sin(TOR.w), c = Math.cos(TOR.w), ende = bahn.lagen.at(-1);
    for (let i = 0; i <= 44; i += 4) { belegt.push({ x: TOR.x - s * i, z: TOR.z - c * i, r: 5 }); if (i < 30) belegt.push({ x: ende.p[0] + ende.vor[0] * i, z: ende.p[2] + ende.vor[2] * i, r: 5 }); }
    for (const l of [...auffahrt, ...abfahrt]) if (l.p[1] - bodenHoehe(l.p[0], l.p[2]) < 9) belegt.push({ x: l.p[0], z: l.p[2], r: 3.5 });
    const schienen = (liste, zu, farben) => { for (const q of [0.75, -0.75, 0]) {
      const punkte = liste.filter((_, i) => i % 3 === 0 || (!zu && i === liste.length - 1)).map(l => v(l.p).addScaledVector(v(l.seite), q).addScaledVector(v(l.oben), q ? 0 : -0.5));
      const m = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(punkte, zu), liste.length, q ? 0.14 : 0.3, 6, zu), new THREE.MeshStandardMaterial({ color: farben[q ? 0 : 1], roughness: 0.4 })); m.castShadow = true; szene.add(m);
    } };
    schienen(runde.lagen, true, ['#ffd23c', '#e8322c']); schienen(auffahrt, false, ['#38b6ff', '#2d7be0']); schienen(abfahrt, false, ['#7ed957', '#37a04a']);
    const stelle = (o, l, hoch) => { o.position.copy(v(l.p)).addScaledVector(v(l.oben), hoch); matrix.makeBasis(v(l.seite), v(l.oben), v(l.vor)); o.quaternion.setFromRotationMatrix(matrix); };
    const alle = [...runde.lagen, ...auffahrt, ...abfahrt], hoelzer = alle.filter((_, i) => i % 2 === 0), querholz = new THREE.InstancedMesh(new THREE.BoxGeometry(1.7, 0.12, 0.25), new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6 }), hoelzer.length);
    hoelzer.forEach((l, i) => { stelle(hilf, l, -0.05); hilf.updateMatrix(); querholz.setMatrixAt(i, hilf.matrix); }); querholz.computeBoundingSphere(); szene.add(querholz);
    const imWeg = (x, z) => belegt.some(b => !b.deko && b.r !== 3.5 && Math.hypot(b.x - x, b.z - z) < b.r), stuetzen = alle.filter((l, i) => i % 14 === 0 && l.oben[1] > 0.75 && l.p[1] - bodenHoehe(l.p[0], l.p[2]) > 1.5 && abstandStrasse(l.p[0], l.p[2]) > 1.4 && Math.hypot(l.p[0] - SEE.x, l.p[2] - SEE.z) > SEE.r && !imWeg(l.p[0], l.p[2]));
    const st = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.32, 1, 8), new THREE.MeshStandardMaterial({ color: '#f4f6fa', roughness: 0.6 }), stuetzen.length);
    hilf.rotation.set(0, 0, 0); stuetzen.forEach(({ p: [x, hoch, z] }, i) => { const y = bodenHoehe(x, z) - 1, h = hoch - 0.7 - y; hilf.position.set(x, y + h / 2, z); hilf.scale.set(1, h, 1); hilf.updateMatrix(); st.setMatrixAt(i, hilf.matrix); }); st.castShadow = true; st.computeBoundingSphere(); szene.add(st);
    // Tor mit bunten Lampen und Pfeilen auf dem Boden
    const b = TOR.breite / 2 + 0.4, y = bodenHoehe(TOR.x, TOR.z), bunt = ['#ffd23c', '#38b6ff', '#7ed957', '#ff4f8b'];
    netz(szene, [...[1, -1].flatMap(k => [[rohr(0.4, 0.5, 9, k * b, 3.5, 0, 12), '#e8322c'], [kugel(0.7, k * b, 8.3, 0, 12), '#ffd23c']]), [box(b * 2 + 1.6, 2.2, 0.5, 0, 6.8, 0), '#6a3aa8'],
      ...Array.from({ length: 11 }, (_, i) => [1, -1].map(k => [kugel(0.24, (i - 5) * 0.8, 6.8 + k * 0.85, -0.3, 7), bunt[(i + (k > 0 ? 0 : 2)) % 4]])).flat(),
      ...Array.from({ length: 5 }, (_, i) => [box(0.28, i === 2 ? 0.9 : 0.5, 0.2, (i - 2) * 0.9, 6.6 + (i === 2 ? 0.2 : 0), -0.3), '#ffffff'])], { x: TOR.x, y, z: TOR.z }, TOR.w);
    for (const k of [1, -1]) hindernisse.dazu({ x: TOR.x + c * b * k, z: TOR.z - s * b * k, r: 0.5, oben: y + 9 });
    const pfeil = new THREE.ShapeGeometry(new THREE.Shape([[-1.6, -1], [0, 1], [1.6, -1], [1.6, 0.3], [0, 2.3], [-1.6, 0.3]].map(([a, d]) => new THREE.Vector2(a, d)))).rotateX(-Math.PI / 2).rotateY(Math.PI), gelb = new THREE.MeshStandardMaterial({ color: '#ffd23c', emissive: '#a86a00', emissiveIntensity: 0.4, side: THREE.DoubleSide });
    for (const i of [7, 14, 21, 28, 35, 42]) { const x = TOR.x - s * i, z = TOR.z - c * i, m = new THREE.Mesh(pfeil, gelb); m.position.set(x, bodenHoehe(x, z) + 0.18, z); m.rotation.set(-Math.atan2(bodenHoehe(x + s, z + c) - bodenHoehe(x - s, z - c), 2), TOR.w, 0, 'YXZ'); szene.add(m); }
    const zug = ['#e8322c', '#2d7be0', '#37a04a', '#ff7a14', '#8a5cf0'].flatMap((f, i, l) => [0, 0.5].map(o => ({ o, i, m: netz(szene, [[box(1.7, 0.7, 2.2, 0, 0.6, 0), f], [box(1.5, 0.8, 0.25, 0, 1.2, -0.9), '#23272e'], ...[-0.4, 0.4].flatMap(x => [[kugel(0.28, x, 1.75, -0.2, 8), '#f2c49a'], [box(0.45, 0.6, 0.35, x, 1.2, -0.2), l[(i + (x > 0 ? 1 : 3)) % 5]]]), ...(i ? [] : [[kegel(0.8, 1.3, 0).rotateX(Math.PI / 2).scale(1, 0.45, 1).translate(0, 0.6, 1.6), '#ffd23c']])], { x: 0, y: 0, z: 0 }) })));
    const hochster = Math.max(...runde.orte.map(p => p[1])), L = runde.laenge, um = a => ((a % L) + L) % L; const wege = [0, L / 2];
    return (dt, zeit, kamera, f) => {
      const ich = f?.bahn ? bahn.aufRunde(f.bahn.s) : null;
      wege.forEach((s, o) => {
        // oben langsam, unten schnell; einem mitfahrenden Auto weichen die Züge aus
        let tempo = Math.sqrt(60 + 13 * (hochster - runde.orte[Math.floor(um(s) / runde.takt) % T][1]));
        if (ich !== null) { const vor = um(s - ich); if (vor < 95) tempo = Math.max(tempo, f.bahn.v * 1.3 + 10); else if (L - vor < 45) tempo = Math.min(tempo, f.bahn.v * 0.6); }
        wege[o] = um(s + dt * tempo);
      });
      if (um(wege[0] - wege[1]) < 25) wege[0] = um(wege[1] + 25); else if (um(wege[1] - wege[0]) < 25) wege[1] = um(wege[0] + 25);
      for (const { o, i, m } of zug) stelle(m, runde.lagen[Math.floor(um(wege[o * 2] - i * 2.6) / runde.takt) % T], 0.1);
    };
  },
};

/** Schnee, Blasen, Konfetti: Punkte in einem Würfel, der mit der Kamera wandert. */
const WETTER = {
  schnee: { n: 1500, farben: ['#ffffff'], gross: 0.24, fall: -3.2, wehen: 1.2 }, blasen: { n: 420, farben: ['#dffaff', '#a8ecff'], gross: 0.34, fall: 2.2, wehen: 0.6, ring: true },
  konfetti: { n: 260, farben: ['#ff4f6b', '#ffd23c', '#38b6ff', '#7ed957', '#ffffff'], gross: 0.26, fall: -1.8, wehen: 1.6 }, asche: { n: 260, farben: ['#5a4a44', '#ff8a3c'], gross: 0.17, fall: -1.1, wehen: 1.2 },
  zucker: { n: 260, farben: ['#ff9cc4', '#ffffff', '#8fe0ff', '#fff27a'], gross: 0.2, fall: -1.4, wehen: 0.8 },
};
function wetter(szene, art) {
  const W = WETTER[art], K = 60, r = zufall(2), pos = new Float32Array(W.n * 3), start = Array.from({ length: W.n * 3 }, () => r() * K), col = [], c = new THREE.Color();
  for (let i = 0; i < W.n; i++) { c.set(W.farben[i % W.farben.length]); col.push(c.r, c.g, c.b); }
  const b = document.createElement('canvas'); b.width = b.height = 32; const k = b.getContext('2d'); k.fillStyle = k.strokeStyle = '#fff'; k.lineWidth = 4; k.beginPath(); k.arc(16, 16, 13, 0, 7); if (W.ring) { k.stroke(); k.beginPath(); k.arc(11, 11, 3, 0, 7); } k.fill();
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size: W.gross, map: new THREE.CanvasTexture(b), vertexColors: true, transparent: true, alphaTest: 0.3, depthWrite: false })); m.frustumCulled = false; szene.add(m);
  const um = (v, mitte) => mitte - K / 2 + ((v - mitte + K / 2) % K + K) % K;
  return (dt, zeit, kamera) => {
    const p = kamera.position;
    for (let i = 0; i < W.n; i++) {
      const j = i * 3; pos[j] = um(start[j] + Math.sin(zeit * 0.7 + i) * W.wehen, p.x); pos[j + 1] = um(start[j + 1] + W.fall * (0.7 + (i % 7) * 0.09) * zeit, p.y); pos[j + 2] = um(start[j + 2] + Math.cos(zeit * 0.6 + i * 2) * W.wehen, p.z);
    }
    g.attributes.position.needsUpdate = true;
  };
}

/** Baut alle Schaustücke einer Welt; liefert die Bewegungen als Funktionen (dt, zeit, kamera). */
export function schmuecke(ort, T) {
  const l = (T.deko ?? []).map(n => DEKO[n](ort)); if (T.wetter) l.push(wetter(ort.szene, T.wetter));
  return l.filter(Boolean);
}

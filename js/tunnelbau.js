// Zeichnet Tunnel, Höhle, Feuerreifen und Teile zum Umfahren zu gewoelbe.js und parcours.js.
import * as THREE from '../lib/three.module.js';
import { bogen, huegel } from './gewoelbe.js';
import { REIFEN, KARTON, TEILE } from './parcours.js';
import { bodenHoehe, rauschen, zufall } from './gelaende.js';
import { MUSTER, NUMMER } from './muster.js';
import { verschmelze, gestalt, eckig, box, kegel, klumpen, kugel } from './formen.js';

/** Schneidet von einem Dreieck weg, was in einer anderen Röhre liegt (aussen(p) < 0). Liefert die Ecken von 0 bis 2 Dreiecken. */
function beschneide(ecken, aussen) {
  const v = ecken.map(aussen); if (v.every(x => x >= 0)) return ecken; if (v.every(x => x < 0)) return [];
  const rest = [];
  ecken.forEach((p, i) => { const k = (i + 1) % 3, q = ecken[k]; if (v[i] >= 0) rest.push(p); if (v[i] >= 0 !== v[k] >= 0) { const t = v[i] / (v[i] - v[k]); rest.push(p.map((x, n) => x + (q[n] - x) * t)); } });
  return rest.length === 4 ? [rest[0], rest[1], rest[2], rest[0], rest[2], rest[3]] : rest;
}
/** Sammelt Vierecke mit Farbe und Muster zu einem Netz. */
class Flaechen {
  constructor() { this.pos = []; this.col = []; this.mus = []; this.c = new THREE.Color(); }
  /** raster[i][j] = [x, y, z, u, v] mit u, v in Metern; art(i, j) → [Farbe, Muster] */
  dazu(raster, art, aussen) {
    for (let i = 0; i < raster.length - 1; i++) for (let j = 0; j < raster[i].length - 1; j++) {
      const [f, m] = art(i, j), g = MUSTER[m].gross, a = raster[i][j], b = raster[i][j + 1], d = raster[i + 1][j], e = raster[i + 1][j + 1]; this.c.set(f);
      for (const ecken of [[a, d, b], [b, d, e]]) for (const p of aussen ? beschneide(ecken, aussen) : ecken) { this.pos.push(p[0], p[1], p[2]); this.col.push(this.c.r, this.c.g, this.c.b); this.mus.push(p[3] / g, p[4] / g, NUMMER[m]); }
    }
  }
  netz() {
    const g = new THREE.BufferGeometry(); for (const [n, l] of [['position', this.pos], ['color', this.col], ['muster', this.mus]]) g.setAttribute(n, new THREE.Float32BufferAttribute(l, 3));
    g.computeVertexNormals(); const s = eckig(); s.side = THREE.DoubleSide; const m = new THREE.Mesh(g, s); m.castShadow = m.receiveShadow = true; return m;
  }
}
const K = 18;

/** Baut alle Hügel; liefert eine Funktion für die Fledermäuse. */
export function baueGewoelbe(szene, gewoelbe, T) {
  const bewegt = [], F = T.boden, [flaeche, hang] = T.muster.boden;
  for (const g of gewoelbe.liste) {
    const f = new Flaechen(), decke = new Flaechen(), hoehle = g.art === 'hoehle', n = g.st.length, r = zufall(71), frei = gewoelbe.ausserhalb(g, true), oben = gewoelbe.ausserhalb(g, false);
    const allein = p => frei([p[0], p[1], p[2]]) >= 1;                      // nicht im Raum einer anderen Röhre
    const welt = (s, q, h) => [s.x + s.dz * q, s.y + h, s.z - s.dx * q];
    const innen = g.st.map((s, i) => { let v = 0, vor; return Array.from({ length: K + 3 }, (_, j) => {
      let [q, h] = bogen(s, Math.PI * Math.min(K, Math.max(0, j - 1)) / K);
      if (hoehle) { const k = 1 + 0.07 * (1 + rauschen(i / 2.3 + 5, j / 2.1)); q *= k; h = Math.min(h * k, huegel(s, q) - 0.8); }                 // Fels nur nach außen gewellt
      const p = welt(s, q, h); if (j === 0 || j === K + 2) p[1] = bodenHoehe(p[0], p[2]) - 1.2;
      if (vor) v += Math.hypot(p[0] - vor[0], p[1] - vor[1], p[2] - vor[2]); vor = p; return [...p, i * 2, v];
    }); });
    const aussen = g.st.map((s, i) => Array.from({ length: K + 3 }, (_, j) => {
      const q = -s.R * Math.cos(Math.PI * Math.min(K, Math.max(0, j - 1)) / K) * -1, ende = i === 0 || i === n - 1 ? 0 : 1, p = welt(s, q, huegel(s, q) + ende * 0.25 * rauschen(i / 2, j / 2));
      if (j === 0 || j === K + 2) p[1] = bodenHoehe(p[0], p[2]) - 2; return [...p, i * 2, q];
    }));
    const wand = hoehle ? new THREE.Color(F.fels).lerp(new THREE.Color('#4a4468'), 0.55) : new THREE.Color(F.fels).lerp(new THREE.Color('#d8d2c6'), 0.55);
    f.dazu(innen, (i, j) => !hoehle && (j < 3 || j > K - 2) ? ['#e9e4d8', 'platten'] : [wand, hoehle ? hang === 'schnee' ? 'schnee' : 'fels' : 'stein'], frei);
    decke.dazu(aussen, (i, j) => j > 3 && j < K - 2 ? [F.wiese, flaeche] : [F.fels, hang], oben);
    // Stirnseiten und Portal
    for (const i of [0, n - 1]) {
      if (!g.offen[i ? 1 : 0]) continue;
      const s = g.st[i], raus = i ? 1 : -1, uv = p => [p[0], p[1], p[2], (p[0] - s.x) * s.dz - (p[2] - s.z) * s.dx, p[1] - s.y];
      f.dazu([innen[i].map(uv), aussen[i].map(uv)], () => [F.fels, hoehle ? hang : 'stein'], frei);
      if (hoehle) { // Felsbrocken rund um den Eingang
        const teile = []; for (let j = 0; j < 13; j++) { const a = Math.PI * j / 12, [q, h] = bogen(s, a), k = 1 + (1.1 + r() * 0.5) / s.W, p = welt(s, q * k + Math.sign(q) * 0.5, h * k + 0.5); teile.push([klumpen(1.1 + r() * 0.6, p[0] + s.dx * raus * 0.3, p[1], p[2] + s.dz * raus * 0.3, j), F.fels, hang]); }
        const m = new THREE.Mesh(verschmelze(teile), eckig()); m.castShadow = m.receiveShadow = true; szene.add(m);
      } else { // gemauerter Bogen, steht etwas vor
        const ring = (k, l) => Array.from({ length: K + 3 }, (_, j) => { const [q, h] = bogen(s, Math.PI * Math.min(K, Math.max(0, j - 1)) / K), p = welt(s, q * (1 + k / s.W), h * (1 + k / s.H)); if (j === 0 || j === K + 2) p[1] = bodenHoehe(p[0], p[2]) - 1; return [p[0] + s.dx * raus * l, p[1], p[2] + s.dz * raus * l, j * 1.1, k + l]; });
        f.dazu([ring(0.02, -0.5), ring(0.02, 0.9), ring(1.1, 0.9), ring(1.1, -0.2)], (_, j) => [j % 2 ? '#b9604a' : '#a4553c', 'ziegel']);
      }
    }
    // Die Hügelfläche wirft Schatten, bekommt aber keinen: Sonst beschattet sie sich selbst in Streifen
    const hg = decke.netz(); hg.receiveShadow = false; szene.add(f.netz(), hg);
    const lampen = [], w = s => Math.atan2(s.dx, s.dz);
    if (!hoehle) for (let i = 2; i < n - 1; i += 4) for (const q of [-2.6, 2.6]) { const s = g.st[i]; if (!allein(welt(s, q, s.H))) continue; const b = box(0.35, 0.14, 1.7).rotateY(w(s)); b.translate(...welt(s, q, s.H * (1 - (2.6 / s.W) ** 2.5) ** 0.4 - 0.12)); lampen.push([b, '#fff1bd']); }
    else {
      const l = Object.fromEntries(['#38e0ff', '#c65bff', '#7ef0a0'].map(f => [f, []]));
      for (let i = 4; i < n - 3; i++) for (const seite of [-1, 1]) if (r() > 0.25) { const s = g.st[i], [x, , z] = welt(s, seite * (s.W - 0.7 - r() * 0.9), 0); if (s.W > (g.ast ? 5 : 7) && allein([x, s.y, z]) && allein(welt(s, seite * (s.W + 0.5), 0))) l[Object.keys(l)[Math.floor(r() * 3)]].push({ x, y: bodenHoehe(x, z) - 0.1, z, w: r() * 6, s: 0.6 + r() * 0.9 }); }
      for (const [farbe, orte] of Object.entries(l)) { const geo = gestalt('kristall', farbe), stoff = new THREE.MeshStandardMaterial({ vertexColors: true, emissive: farbe, emissiveIntensity: 0.6, roughness: 0.15, flatShading: true }), m = new THREE.InstancedMesh(geo, stoff, Math.max(1, orte.length)), h = new THREE.Object3D(); m.count = orte.length; orte.forEach((p, i) => { h.position.set(p.x, p.y, p.z); h.rotation.y = p.w; h.scale.setScalar(p.s); h.updateMatrix(); m.setMatrixAt(i, h.matrix); }); m.computeBoundingSphere(); szene.add(m); }
      // Tropfsteine hängen nur dort, wo genug Platz darunter ist
      const steine = []; for (let i = 5; i < n - 5; i++) for (let k = 0; k < 2; k++) { const s = g.st[i], q = (r() - 0.5) * s.W * 1.3, hoch = 0.9 + r() * 1.7, d = s.H * (1 - (Math.abs(q) / s.W) ** 2.5) ** 0.4; if (d - hoch > 5 && allein(welt(s, q, d))) steine.push([kegel(0.3 + r() * 0.25, hoch, 0, 0, 0, 6).rotateX(Math.PI).translate(...welt(s, q, d - hoch / 2 + 0.7)), wand, 'fels']); }
      if (steine.length) szene.add(new THREE.Mesh(verschmelze(steine), eckig()));
      const M = g.st[g.bauchStelle], tier = verschmelze([[kugel(0.16), '#2a2044'], ...[1, -1].map(s => [new THREE.ConeGeometry(0.3, 1, 3).scale(1, 1, 0.08).rotateX(Math.PI / 2).rotateY(s * 1.4).translate(s * 0.5, 0.08, 0), '#4a3a74'])]), fl = new THREE.InstancedMesh(tier, eckig(false), 9), h = new THREE.Object3D(); fl.frustumCulled = false; szene.add(fl);
      bewegt.push((dt, zeit, kamera) => { fl.visible = Math.hypot(kamera.position.x - M.x, kamera.position.z - M.z) < 70; if (!fl.visible) return; for (let i = 0; i < 9; i++) { const a = zeit * (1.1 + i * 0.07) + i * 0.7, R = 4 + (i % 4) * 1.3; h.position.set(M.x + Math.sin(a) * R, M.y + 6.6 + Math.sin(zeit * 2 + i) * 0.7, M.z + Math.cos(a) * R); h.rotation.set(0, a + Math.PI / 2, Math.sin(zeit * 14 + i) * 0.5); h.updateMatrix(); fl.setMatrixAt(i, h.matrix); } fl.instanceMatrix.needsUpdate = true; });
    }
    if (lampen.length) szene.add(new THREE.Mesh(verschmelze(lampen), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })));
  }
  return bewegt;
}

/** Feuerreifen mit lodernden Flammen, Kartons, Fässer und Kegel. */
export class Parcoursbild {
  constructor(szene, parcours) {
    this.p = parcours; const h = this.hilf = new THREE.Object3D(); h.rotation.order = 'YXZ'; const R = parcours.reifen;
    const teile = [[new THREE.TorusGeometry(REIFEN.r, 0.22, 8, 40), '#3a2a26'], ...Array.from({ length: 12 }, (_, i) => [new THREE.TorusGeometry(REIFEN.r, 0.26, 8, 4, 0.18).rotateZ(i * Math.PI / 6), '#ffcf3a']), ...[-1, 1].map(s => [box(0.35, 5, 0.35, s * (REIFEN.r + 0.1), -REIFEN.hoch + 1.6, 0), '#3a2a26'])];
    const reif = new THREE.InstancedMesh(verschmelze(teile), eckig(false), R.length); R.forEach((r, i) => { h.position.set(r.x, r.y, r.z); h.rotation.set(0, r.w, 0); h.updateMatrix(); reif.setMatrixAt(i, h.matrix); }); reif.castShadow = true; reif.frustumCulled = false; szene.add(reif);
    this.je = 30; this.flammen = [['#ff5a0a', 1], ['#ffe04a', 0.6]].map(([f, g]) => { const m = new THREE.InstancedMesh(new THREE.ConeGeometry(0.5, 2.3, 7).translate(0, 0.9, 0), new THREE.MeshBasicMaterial({ color: f, transparent: true, opacity: 0.85, depthWrite: false }), R.length * this.je); m.frustumCulled = false; szene.add(m); return { m, g }; });
    // Alles zum Umfahren: Kartons mit Klebeband, Fässer, Leitkegel
    const G = KARTON.gross, F = TEILE.fass, K = TEILE.kegel, streifen = (r0, r1, h, y, f) => [new THREE.CylinderGeometry(r0, r1, h, 14).translate(0, y, 0), f];
    const formen = {
      karton: [[box(G, G, G), '#c89a5e', 'stoff'], [box(G * 1.01, G * 1.01, 0.2), '#ecd9ae'], [box(0.36, 0.3, G * 1.012, 0, 0.25, 0), '#a8763e']],
      fass: [streifen(F.b / 2 - 0.03, F.b / 2 - 0.03, F.h, 0, '#2d7be0'), ...[-0.5, 0, 0.5].map(y => streifen(F.b / 2, F.b / 2, 0.1, y * F.h * 0.9, '#1b4f9c')), streifen(F.b / 2 - 0.01, F.b / 2 - 0.01, 0.3, 0.36, '#ffd23c')],
      kegel: [[box(K.b, 0.08, K.b, 0, -K.h / 2 + 0.04, 0), '#e8501a'], streifen(0.07, 0.3, K.h - 0.08, 0.04, '#ff6a1a'), streifen(0.165, 0.215, 0.2, 0.08, '#ffffff')],
    };
    this.teile = Object.entries(formen).map(([art, t]) => {
      const waende = parcours.waende.filter(w => w.art === art), m = new THREE.InstancedMesh(verschmelze(t), eckig(art === 'karton'), waende.reduce((a, w) => a + w.kartons.length, 0));
      m.castShadow = m.receiveShadow = true; m.frustumCulled = false; szene.add(m); return { m, waende };
    });
  }
  zeichne(zeit, f) {
    const h = this.hilf, { reifen } = this.p;
    for (const { m, g } of this.flammen) {
      let n = 0;
      reifen.forEach((r, i) => { if (Math.hypot(r.x - f.x, r.z - f.z) > 220) return;
        for (let k = 0; k < this.je; k++) { const a = k / this.je * 2 * Math.PI, x = Math.cos(a) * REIFEN.r, y = Math.sin(a) * REIFEN.r, s = g * (0.75 + 0.35 * Math.sin(zeit * 11 + k * 2.4 + i) + (r.pause ? 0.7 : 0)); h.position.set(r.x + Math.cos(r.w) * x, r.y + y, r.z - Math.sin(r.w) * x); h.rotation.set(Math.sin(zeit * 7 + k) * 0.25, r.w, -Math.cos(a) * 0.5); h.scale.set(g + 0.2, s, g + 0.2); h.updateMatrix(); m.setMatrixAt(n++, h.matrix); } });
      m.count = n; m.instanceMatrix.needsUpdate = true;
    }
    for (const { m, waende } of this.teile) {
      let i = 0, neu = false;
      for (const W of waende) { if (W.neu) for (const [j, k] of W.kartons.entries()) { h.position.set(k.x, k.y, k.z); h.rotation.set(k.nick, k.w, 0); h.scale.setScalar(k.gross || 1e-4); h.updateMatrix(); m.setMatrixAt(i + j, h.matrix); neu = true; } i += W.kartons.length; W.neu = false; }
      if (neu) m.instanceMatrix.needsUpdate = true;
    }
  }
}

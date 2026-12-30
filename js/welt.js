// Sichtbare Landschaft nach einem Eintrag aus themen.js: Boden, Straßen, See, Pflanzen, Dorf, Himmel. Meldet Hindernisse an die Fahrphysik.
import * as THREE from '../lib/three.module.js';
import { RASTER, STRASSEN, RAMPEN, LOOPING, loopingSpur, SEE, MEER, ZELLE, bodenHoehe, abstandStrasse, rauschen, zufall, misch, weich } from './gelaende.js';
import { gestalt, verschmelze, eckig, box, rohr, kugel, kegel, klumpen, instanzen, kachel } from './formen.js';
import { schmuecke } from './deko.js';
import { abstandRunde } from './luft.js';
import { FAELLT } from './baeume.js';
import { bemustere } from './oberflaeche.js';
import { baueGewoelbe } from './tunnelbau.js';

const farbe = f => new THREE.Color(f);

// ---------- Boden ----------
function boden(F, M, gewoelbe) {
  const { N, hoehen, strassenAbstand, weltX } = RASTER, B = N + 1;
  const pos = new Float32Array(B * B * 3), col = new Float32Array(B * B * 3), idx = new Uint32Array(N * N * 6), steine = new Float32Array(B * B);
  const [wiese, hell, dunkel, fels, gipfel, ufer, saum] = ['wiese', 'hell', 'dunkel', 'fels', 'gipfel', 'ufer', 'saum'].map(k => farbe(F[k])), c = new THREE.Color();
  for (let k = 0; k < B; k++) for (let i = 0; i < B; i++) {
    const j = k * B + i, x = weltX(i), z = weltX(k), y = hoehen[j];
    pos.set([x, y, z], j * 3);
    const sx = hoehen[k * B + Math.min(N, i + 1)] - hoehen[k * B + Math.max(0, i - 1)], sz = hoehen[Math.min(N, k + 1) * B + i] - hoehen[Math.max(0, k - 1) * B + i];
    const steil = Math.hypot(sx, sz) / (2 * ZELLE), n = rauschen(x / 38, z / 38), m = rauschen(x / 7, z / 7);
    c.copy(wiese).lerp(n > 0 ? hell : dunkel, Math.min(1, Math.abs(n) * 1.5)).offsetHSL(0, 0, m * 0.025);
    steine[j] = weich(0.6, 0.95, steil + m * 0.1); c.lerp(fels, steine[j]);
    c.lerp(gipfel, weich(F.gipfelAb, F.gipfelAb + 12, y + m * 6));
    c.lerp(ufer, weich(1.9, 0.9, y - SEE.y) * weich(SEE.r + 30, SEE.r + 12, Math.hypot(x - SEE.x, z - SEE.z)));
    const o = gewoelbe.ort(x, z); if (o && Math.abs(o.q) < o.s.W + 1.5) { c.copy(fels).multiplyScalar(0.8); steine[j] = 1; }     // Felsboden in Tunnel und Höhle
    c.lerp(saum, (o ? 0 : 0.6) * weich(2.2, 0, strassenAbstand[j]));
    col.set([c.r, c.g, c.b], j * 3);
  }
  let o = 0;
  for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const a = k * B + i, b = a + 1, d = a + B, e = d + 1; idx.set([a, d, b, b, d, e], o); o += 6; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setAttribute('fels', new THREE.BufferAttribute(steine, 1));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  // In Kacheln zerlegt, damit nur gezeichnet wird, was im Blick ist. Alle Kacheln teilen sich dieselben Ecken.
  const gruppe = new THREE.Group(), stoff = bemustere(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }), 'boden', M.boden), S = N / 8;
  for (let a = 0; a < 8; a++) for (let b = 0; b < 8; b++) {
    const teil = new Uint32Array(S * S * 6), kachel = new THREE.BufferGeometry(); let tief = Infinity, hoch = -Infinity;
    for (let k = 0; k < S; k++) { const von = ((a * S + k) * N + b * S) * 6; teil.set(idx.subarray(von, von + S * 6), k * S * 6); }
    for (const j of teil) { tief = Math.min(tief, hoehen[j]); hoch = Math.max(hoch, hoehen[j]); }
    for (const n of ['position', 'color', 'fels', 'normal']) kachel.setAttribute(n, g.attributes[n]);
    kachel.setIndex(new THREE.BufferAttribute(teil, 1));
    const halb = S * ZELLE / 2; kachel.boundingSphere = new THREE.Sphere(new THREE.Vector3(weltX(b * S) + halb, (tief + hoch) / 2, weltX(a * S) + halb), Math.hypot(halb, halb, (hoch - tief) / 2));
    const m = new THREE.Mesh(kachel, stoff); m.receiveShadow = true; gruppe.add(m);
  }
  return gruppe;
}

// ---------- Straßen ----------
function strassenBild(art, F) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const k = c.getContext('2d'), r = zufall(5), [belag, zwei, drei] = F[art];
  k.fillStyle = belag; k.fillRect(0, 0, 256, 512);
  if (F.regenbogen && art === 'asphalt') ['#ff7a8a', '#ffb26b', '#ffe88a', '#9fe89a', '#8fc8ff', '#c0a4ff'].forEach((f, i) => { k.fillStyle = f; k.fillRect(i * 256 / 6, 0, 256 / 6 + 1, 512); });
  if (art !== 'bahn') for (let i = 0; i < 5000; i++) { k.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.07})`; k.fillRect(r() * 256, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  if (art === 'erde') {
    k.fillStyle = 'rgba(60,40,20,.22)'; k.fillRect(48, 0, 42, 512); k.fillRect(166, 0, 42, 512);
    k.globalAlpha = 0.55; k.fillStyle = zwei; for (let i = 0; i < 260; i++) k.fillRect(112 + r() * 30, r() * 512, 4, 9); k.globalAlpha = 1;
  } else if (art === 'bahn') {
    k.fillStyle = 'rgba(0,0,0,.18)'; for (const x of [36, 88, 160, 212]) k.fillRect(x, 0, 8, 512);
    k.fillStyle = zwei; k.fillRect(0, 0, 14, 512); k.fillRect(242, 0, 14, 512);
    k.fillStyle = drei; k.fillRect(122, 0, 12, 270);
  } else {
    if (!F.regenbogen) { // dunklere Fahrspuren, geflickte Stellen und feine Risse
      for (const x of [36, 86, 142, 192]) { const v = k.createLinearGradient(x, 0, x + 30, 0); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.5, 'rgba(0,0,0,.13)'); v.addColorStop(1, 'rgba(0,0,0,0)'); k.fillStyle = v; k.fillRect(x, 0, 30, 512); }
      k.fillStyle = 'rgba(0,0,0,.12)'; k.fillRect(150, 300, 58, 84);
      k.strokeStyle = 'rgba(0,0,0,.2)'; k.lineWidth = 0.9; for (const [x, y] of [[40, 90], [200, 150], [70, 400]]) { k.beginPath(); k.moveTo(x, y); for (let i = 1; i < 9; i++) k.lineTo(x + i * 1.5 + (r() - 0.5) * 9, y + i * 11); k.stroke(); }
    }
    k.fillStyle = zwei; k.fillRect(12, 0, 7, 512); k.fillRect(237, 0, 7, 512); k.fillRect(125, 0, 6, 270);
  }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function strassen(F, M) {
  const g = new THREE.Group();
  STRASSEN.forEach((s, nr) => {
    const Q = 6, pos = [], uv = [], idx = [], takt = Math.round(s.laenge / 14);
    const hoch = 0.04 + (STRASSEN.length - nr) * 0.006;     // Ringstraße liegt an Einmündungen oben
    for (const q of s.stellen) for (let j = 0; j <= Q; j++) {
      const v = (j / Q - 0.5) * s.breite, x = q.x - q.dz * v, z = q.z + q.dx * v;
      pos.push(x, bodenHoehe(x, z) + hoch, z); uv.push(j / Q, q.s / s.laenge * takt);
    }
    for (let i = 0; i < s.stellen.length - 1; i++) for (let j = 0; j < Q; j++) { const a = i * (Q + 1) + j, b = a + 1, c = a + Q + 1, d = c + 1; idx.push(a, b, c, b, d, c); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, bemustere(new THREE.MeshStandardMaterial({ map: strassenBild(s.art, F), roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 - (STRASSEN.length - nr) * 0.6, polygonOffsetUnits: -2 }), 'strasse', [M[s.art] ?? 'glatt']));
    m.receiveShadow = true; g.add(m);
  });
  return g;
}

// ---------- Rampen ----------
function rampen() {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const k = c.getContext('2d'); k.fillStyle = '#ff6a13'; k.fillRect(0, 0, 128, 128);
  k.fillStyle = '#ffd23c'; for (const y of [0, 64]) { k.beginPath(); k.moveTo(20, y + 6); k.lineTo(64, y + 40); k.lineTo(108, y + 6); k.lineTo(108, y + 24); k.lineTo(64, y + 58); k.lineTo(20, y + 24); k.fill(); }
  const bild = new THREE.CanvasTexture(c); bild.colorSpace = THREE.SRGBColorSpace; bild.wrapT = THREE.RepeatWrapping; bild.anisotropy = 4;
  const g = new THREE.Group();
  for (const p of RAMPEN) {
    const s = Math.sin(p.w), co = Math.cos(p.w), pos = [], uv = [], idx = [], T = 20, L = p.auf + p.ab;
    const ecke = (q, l, h) => { const x = p.x + s * l + co * q, z = p.z + co * l - s * q; return [x, bodenHoehe(x, z) + h, z]; };
    const oben = l => l < p.auf ? p.hoch * l / p.auf : p.hoch * (1 - (l - p.auf) / p.ab);
    const ls = [...Array.from({ length: T + 1 }, (_, i) => p.auf * i / T), ...Array.from({ length: 6 }, (_, i) => p.auf + p.ab * (i + 1) / 6)];
    for (const l of ls) for (const [q, h] of [[-p.breite / 2, 0], [-p.breite / 2, 1], [p.breite / 2, 1], [p.breite / 2, 0]]) {
      pos.push(...ecke(q, l, h ? oben(l) + 0.03 : -0.6)); uv.push(h ? (q > 0 ? 1 : 0) : 0.02, -l / 5);
    }
    for (let i = 0; i < ls.length - 1; i++) for (let j = 0; j < 3; j++) { const a = i * 4 + j, b = a + 1, d = a + 4, e = d + 1; idx.push(a, d, b, b, d, e); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bild, roughness: 0.5, side: THREE.DoubleSide, flatShading: true }));
    m.castShadow = m.receiveShadow = true; g.add(m);
  }
  return g;
}

// ---------- Looping ----------
function looping(hindernisse, [belag, rand, linie]) {
  const { x, y, z, w, r, breite, versatz } = LOOPING, s = Math.sin(w), c = Math.cos(w), g = new THREE.Group(), T = 96;
  const band = (querschnitt, stoff) => {        // querschnitt: [quer, nach innen]
    const pos = [], idx = [], Q = querschnitt.length;
    for (let i = 0; i <= T; i++) {
      const a = 2 * Math.PI * i / T;
      for (const [q, n] of querschnitt) {
        const vor = (r - n) * Math.sin(a), seite = loopingSpur(a, 1) + q;
        pos.push(x + s * vor + c * seite, y + r - (r - n) * Math.cos(a) + 0.06, z + c * vor - s * seite);
      }
      if (i < T) for (let j = 0; j < Q - 1; j++) { const o = i * Q + j; idx.push(o, o + 1, o + Q, o + 1, o + Q + 1, o + Q); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, stoff); m.castShadow = m.receiveShadow = true; g.add(m);
  };
  const lack = f => new THREE.MeshStandardMaterial({ color: f, roughness: 0.4, side: THREE.DoubleSide }), b = breite / 2;
  band([[-b, 0], [b, 0]], lack(belag));
  band([[-0.35, 0.02], [0.35, 0.02]], lack(linie));
  for (const k of [-1, 1]) band([[k * b, -0.25], [k * b, 0.45], [k * (b + 0.22), 0.45], [k * (b + 0.22), -0.25], [k * b, -0.25]], lack(rand));
  // Stützen links und rechts, wo die Bahn senkrecht steht
  const pfosten = lack('#e8edf2');
  for (const [a, vor] of [[Math.PI / 2, r], [Math.PI * 1.5, -r]]) for (const k of [-1, 1]) {
    const q = loopingSpur(a, 1) + k * (b + 0.45), px = x + s * vor + c * q, pz = z + c * vor - s * q;
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, r + 2, 10), pfosten);
    m.position.set(px, y + r / 2 - 0.4, pz); m.castShadow = true; g.add(m);
  }
  // Wer auf der falschen Spur kommt, stößt an den Fuß der Bahn
  for (const k of [1, -1]) { const l = k * r * 0.6, q = -k * versatz / 2; hindernisse.dazu({ x: x + s * l + c * q, z: z + c * l - s * q, w, hx: b, hz: 0.6, oben: y + 1.4 }); }
  // Pfeile vor beiden Einfahrten
  const pfeil = new THREE.ShapeGeometry(new THREE.Shape([[-1.5, -0.9], [0, 0.9], [1.5, -0.9], [1.5, 0.3], [0, 2.1], [-1.5, 0.3]].map(([a, d]) => new THREE.Vector2(a, d)))).rotateX(-Math.PI / 2).rotateY(Math.PI);
  for (const k of [1, -1]) for (const l of [16, 22, 28]) {
    const q = -k * versatz / 2, m = new THREE.Mesh(pfeil, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.6, polygonOffset: true, polygonOffsetFactor: -14, polygonOffsetUnits: -4 }));
    m.position.set(x - s * l * k + c * q, y + 0.13, z - c * l * k - s * q); m.rotation.y = w + (k > 0 ? 0 : Math.PI); g.add(m);
  }
  return g;
}

// ---------- Pflanzen und Steine ----------
/** Kein Hindernis auf See, Looping, Anfahrt und Flugbahn der Rampen. */
const freieBahn = (x, z, r = 0) => Math.hypot(x - SEE.x, z - SEE.z) > SEE.r + 14 + r
  && Math.hypot(x - LOOPING.x, z - LOOPING.z) > 20 + r
  && RAMPEN.every(p => {
    const dx = x - p.x, dz = z - p.z, l = dx * Math.sin(p.w) + dz * Math.cos(p.w), q = dx * Math.cos(p.w) - dz * Math.sin(p.w);
    return l < -35 - r || l > 95 + r || Math.abs(q) > 12 + r;
  });
function bepflanzen(szene, hindernisse, belegt, liste) {
  const r = zufall(42), wald = (x, z) => rauschen(x / 75 + 20, z / 75 + 4);
  const orte = {
    wald: (x, z, R) => wald(x, z) > 0.12 || R > 520, licht: (x, z, R) => wald(x, z) < 0.05 && wald(x, z) > -0.35 && R < 515,
    wiese: (x, z, R) => wald(x, z) < 0 && R < 505, rand: (x, z, R) => R > 507, see: (x, z) => Math.hypot(x - SEE.x, z - SEE.z) < SEE.r + 40, '': (x, z, R) => R > 40 && R < 515,
  };
  for (const [form, zahl, luft, wo, gr, farben, radius] of liste) {
    const n = Math.round(zahl * 1.55), plaetze = (farben ?? [undefined]).map(() => []);
    for (let i = 0, v = 0; i < n && v < n * 30; v++) {
      const x = (r() - 0.5) * 1130, z = (r() - 0.5) * 1130, R = Math.hypot(x, z);
      if (R > 575 || abstandStrasse(x, z) < luft || !orte[wo](x, z, R) || !freieBahn(x, z) || belegt.some(b => Math.hypot(x - b.x, z - b.z) < b.r + luft)) continue;
      const s = misch(gr[0], gr[1], r()), y = bodenHoehe(x, z) - 0.12 * s;
      if (y > 60) continue;
      const p = { x, y, z, w: r() * 6.3, s, hell: 0.85 + r() * 0.3 }; plaetze[i++ % plaetze.length].push(p);
      if (radius && FAELLT[form]) { p.hoch = FAELLT[form]; hindernisse.dazu({ x, z, r: radius * s, oben: y + p.hoch * 0.8 * s, baum: p }); }
      else if (radius && radius * s > 0.3) hindernisse.dazu({ x, z, r: radius * s * (radius > 0.6 && s < 0.9 ? 0.8 : 1), oben: y + (radius > 0.6 ? 1 : 5) * s });
    }
    plaetze.forEach((l, i) => instanzen(szene, gestalt(form, farben?.[i]), l, !/blume|farn|seegras|schneehaufen/.test(form)));
  }
}

// ---------- Dorf ----------
/** Prisma mit Giebel: b breit, t tief, Traufe bei y0, First h höher. */
function giebel(b, t, y0, h) {
  const f = new THREE.Shape([new THREE.Vector2(-b / 2, 0), new THREE.Vector2(b / 2, 0), new THREE.Vector2(0, h)]);
  return new THREE.ExtrudeGeometry(f, { depth: t, bevelEnabled: false }).translate(0, y0, -t / 2);
}
/** Jede Scheibe spiegelt ein wenig anders. */
const tonung = (f, saat) => farbe(f).multiplyScalar(0.8 + 0.45 * Math.abs(Math.sin(saat * 12.9) * 43.7 % 1));
function hausGeo({ b, t, h, wand, dach, scheiben = '#4c7f9e', kamin = true, muster: [mw, md] = [] }) {
  const g = [[box(b, h + 3, t, 0, (h - 3) / 2, 0), wand, mw], [giebel(b, t, h, b * 0.42), wand, mw], [box(b + 0.2, 0.7, t + 0.2, 0, 0.2, 0), '#8c8478', 'stein']];
  const L = Math.hypot(b / 2, b * 0.42) + 0.7, wi = Math.atan2(b * 0.42, b / 2);
  for (const s of [-1, 1]) g.push([new THREE.BoxGeometry(L, 0.28, t + 1.2).translate(s * L / 2, 0, 0).rotateZ(-s * wi).translate(0, h + b * 0.42 + 0.12, 0), dach, md]);
  // Vorderseite zeigt nach +z
  g.push([box(1.3, 2.3, 0.14, 0, 1.4, t / 2), '#7b4a2a', 'bretter'], [box(1.7, 2.6, 0.08, 0, 1.45, t / 2), '#fbf7ea'], [kugel(0.07, 0.45, 1.4, t / 2 + 0.1, 6), '#e0b84a']);
  const fenster = (x, y, z, quer) => { g.push([quer ? box(0.1, 1.4, 1.5, x, y, z) : box(1.5, 1.4, 0.1, x, y, z), '#fbf7ea'], [quer ? box(0.16, 1.1, 1.2, x, y, z) : box(1.2, 1.1, 0.16, x, y, z), tonung(scheiben, x + y + z), 'glas'],
    // Fensterkreuz und Fensterbank
    [quer ? box(0.2, 1.1, 0.07, x, y, z) : box(0.07, 1.1, 0.2, x, y, z), '#fbf7ea'], [quer ? box(0.2, 0.07, 1.2, x, y + 0.12, z) : box(1.2, 0.07, 0.2, x, y + 0.12, z), '#fbf7ea'], [quer ? box(0.44, 0.1, 1.7, x, y - 0.74, z) : box(1.7, 0.1, 0.44, x, y - 0.74, z), '#b9b2a4', 'putz']); };
  for (const z of [t / 2, -t / 2]) for (const x of [-b * 0.32, b * 0.32]) for (let y = 2; y < h - 0.6; y += 2.9) fenster(x, y, z);
  for (const x of [b / 2, -b / 2]) for (const z of [-t * 0.25, t * 0.25]) fenster(x, 2, z, true);
  if (kamin) g.push([box(0.8, 2.6, 0.8, b * 0.24, h + b * 0.36, -t * 0.2), '#a4553c', 'ziegel'], [box(1, 0.18, 1, b * 0.24, h + b * 0.36 + 1.3, -t * 0.2), '#8c8478', 'putz']);
  return g;
}
/** Haus mit flachem Dach; zier bestimmt den Aufbau. */
function flachGeo({ b, t, h, wand, dach, scheiben, zier, muster: [mw, md] = [] }) {
  const g = [[box(b, h + 3, t, 0, (h - 3) / 2, 0), wand, mw], [box(b + 0.2, 0.7, t + 0.2, 0, 0.2, 0), '#8c8478', 'stein'], [box(b + 0.3, 0.35, t + 0.3, 0, h + 0.12, 0), dach, md]];
  g.push([box(1.8, 2.5, 0.12, 0, 1.45, t / 2), dach], [box(1.4, 2.2, 0.18, 0, 1.4, t / 2), scheiben]);
  const nx = Math.max(2, Math.round(b / 2.6)), nz = Math.max(2, Math.round(t / 2.6));
  for (let y = 2, k = 0; y < h - 0.8; y += 2.9, k++) {
    for (const s of [1, -1]) for (let i = 0; i < nx; i++) { const x = ((i + 0.5) / nx - 0.5) * b; if (k || s < 0 || Math.abs(x) > 1.8) g.push([box(b / nx * 0.6, 1.5, 0.14, x, y, s * t / 2), tonung(scheiben, x + y + s), 'glas']); }
    for (const s of [1, -1]) for (let i = 0; i < nz; i++) g.push([box(0.14, 1.5, t / nz * 0.6, s * b / 2, y, ((i + 0.5) / nz - 0.5) * t), tonung(scheiben, i + y * 1.3 + s), 'glas']);
  }
  const ecken = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z]) => [x * b / 2, z * t / 2]);
  if (zier === 'technik') g.push([box(b * 0.3, 1.6, t * 0.3, b * 0.18, h + 0.9, -t * 0.15), '#9aa2aa', 'blech'], [rohr(0.06, 0.1, 4, -b * 0.25, h + 2, t * 0.1, 5), '#d23a2e']);
  if (zier === 'kuppel') g.push([kugel(Math.min(b, t) * 0.36, 0, h + 0.2, 0, 16).scale(1, 1, 1), scheiben], [rohr(0.05, 0.08, 2.4, b * 0.38, h + 1.2, t * 0.3, 5), '#ffffff'], [kugel(0.25, b * 0.38, h + 2.5, t * 0.3, 7), '#ff5bd0']);
  if (zier === 'zinnen') for (const [x, z] of ecken) g.push([box(1, 1.1, 1, x * 0.92, h + 0.7, z * 0.92), wand, mw]);
  if (zier === 'zinnen') g.push([new THREE.SphereGeometry(Math.min(b, t) * 0.25, 14, 8, 0, 7, 0, Math.PI / 2).translate(0, h + 0.25, 0), dach]);
  if (zier === 'saeulen') { for (let i = 0; i < 4; i++) g.push([rohr(0.32, 0.38, h, ((i + 0.5) / 4 - 0.5) * b * 1.15, h / 2, t / 2 + 0.9, 9), '#f4efdf', 'putz']); g.push([box(b + 0.8, 0.6, 2.4, 0, h + 0.2, t / 2 + 0.3), dach, md], [giebel(b + 0.6, t + 1.6, h + 0.4, b * 0.18), dach, md]); }
  if (zier === 'noppen') for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) g.push([rohr(0.95, 0.95, 0.7, (i - 1) * b / 3, h + 0.6, (k - 1) * t / 3, 14), dach]);
  if (zier === 'tuerme') for (const [x, z] of ecken) g.push([rohr(0.9, 0.9, h + 5, x, (h + 1) / 2, z, 10), wand, mw], [kegel(1.35, 2.8, h + 4.3, x, z, 10), dach, md]);
  return g;
}
/** Turm auf dem Hügel mit Aufbau je nach Welt. */
function turmGeo({ wand, dach, rotor, streifen }, [mw, md] = []) {
  const g = [[rohr(2.4, 3.8, 14, 0, 5, 0, 10), wand, mw], [kegel(3, 3, 13.4), dach, md], [box(1.4, 2.4, 0.4, 0, 1.2, 3.6), rotor === 'rakete' ? '#2d7be0' : '#7b4a2a']];
  if (rotor === 'rakete') g.push([kegel(2.5, 4, 14, 0, 0, 14), dach], ...[0, 1, 2, 3].map(i => [box(0.35, 5, 2.6).translate(0, 1.5, 4.2).rotateY(Math.PI / 4 + i * Math.PI / 2), dach]), [kugel(0.95, 0, 8.4, 2.4, 14), '#2d7be0']);
  else g.push([box(0.9, 0.9, 0.3, 0, 7, 2.95), '#4c7f9e']);
  if (rotor === 'kugel') g.push([kugel(4, 0, 12.5, 0, 16).scale(1, 0.7, 1).translate(0, 3.75, 0), '#aebac4'], [rohr(0.15, 0.4, 12, 0, 20, 0, 6), dach]);
  if (streifen) for (const y of [2.5, 5.5, 8.5]) { const r = 3.8 - (y + 2) * 0.1; g.push([rohr(r - 0.02, r + 0.13, 1.5, 0, y, 0, 10), streifen]); }
  return g;
}
const ROTOR = {
  muehle: () => [[box(0.7, 0.7, 1.6, 0, 0, -0.4), '#6d4a2c'], ...[0, 1, 2, 3].flatMap(i => [[box(0.22, 8, 0.2, 0, 4, 0).rotateZ(i * Math.PI / 2), '#6d4a2c'], [box(1.5, 6.2, 0.07, 0.8, 4.8, 0).rotateZ(i * Math.PI / 2), i % 2 ? '#e2532f' : '#fffaf0']])],
  riesenrad: () => [[box(1, 1, 2, 0, 0, -0.6), '#23272e'], ...[0, 1.4].map(z => [new THREE.TorusGeometry(9, 0.16, 6, 40).translate(0, 0, z), '#ffffff']), ...Array.from({ length: 10 }, (_, i) => i * Math.PI / 5).flatMap((a, i) => [[box(0.14, 9, 0.14, 0, 4.5, 0.7).rotateZ(a), '#ffd23c'], [kugel(0.95, Math.sin(a) * 9, Math.cos(a) * 9, 0.7, 10), ['#ff4f6b', '#38b6ff', '#7ed957', '#ffd23c', '#b47aff'][i % 5]]])],
};
function dorf(szene, hindernisse, belegt, T) {
  const D = T.dorf, r = zufall(11), stoff = eckig();
  const bauten = [];        // Baupläne für haeuser.js: Risse und Einsturz
  const stelle = (geo, x, z, w, hx, hz, oben, plan) => {
    const y = bodenHoehe(x, z), m = new THREE.Mesh(geo, stoff);
    m.position.set(x, y, z); m.rotation.y = w; m.castShadow = m.receiveShadow = true; szene.add(m);
    const hindernis = { x, z, w, hx, hz, oben: y + oben, haus: true };
    hindernisse.dazu(hindernis); bauten.push({ x, y, z, w, b: hx * 2, t: hz * 2, ...plan, netz: m, hindernis }); belegt.push({ x, z, r: Math.hypot(hx, hz) });
    return m;
  };
  let nr = 0;
  const zeile = (strasse, von, bis, takt) => {
    for (const seite of [-1, 1]) for (let i = von; i <= bis; i += takt) {
      const [b0, b1] = D.breit ?? [8, 11], q = strasse[i], b = b0 + r() * (b1 - b0), t = b0 - 1 + r() * (b1 - b0), los = r(), ab = 4.5 + 6 + t / 2 + r() * 3;
      let h = D.hoch[Math.floor(los * D.hoch.length)];
      const x = q.x - q.dz * seite * ab, z = q.z + q.dx * seite * ab;
      if (abstandStrasse(x, z) < Math.max(b, t) / 2 + 3 || belegt.some(o => Math.hypot(o.x - x, o.z - z) < o.r + b * 0.72)) continue;
      if (D.strassen && !freieBahn(x, z, b * 0.7)) continue;
      if (h > 9 && abstandRunde(x, z) < 20) h = 9;                    // Platz für die Himmelsrunde
      const w = Math.atan2(q.dz * seite, -q.dx * seite);              // Tür zur Straße
      const plan = { b, t, h, wand: D.waende[nr % D.waende.length], dach: D.daecher[Math.floor(r() * D.daecher.length)], scheiben: D.scheiben, zier: D.zier, muster: [T.muster.waende[nr % T.muster.waende.length], T.muster.dach] };
      const flach = D.art === 'flach';
      stelle(verschmelze(flach ? flachGeo(plan) : hausGeo(plan)), x, z, w, b / 2, t / 2, h + (flach ? 1 : 3), { ...plan, first: flach ? 0 : b * 0.42, fenster: D.scheiben ?? '#4c7f9e', name: D.name }); nr++;
    }
  };
  const haupt = STRASSEN[1].stellen, mitte = haupt.reduce((a, q, i) => Math.hypot(q.x, q.z) < Math.hypot(haupt[a].x, haupt[a].z) ? i : a, 0);
  zeile(haupt, mitte - 42, mitte + 42, 11);
  // Halle am Feldweg
  const H = T.halle, [hw, hd] = T.muster.halle, f = STRASSEN[2].stellen[62], sx = f.x + f.dz * 17, sz = f.z - f.dx * 17;
  const tor = [[box(4.4, 4.4, 0.16, 0, 2.4, 8), '#fbf7ea'], [box(4, 4.1, 0.2, 0, 2.3, 8), farbe(H.wand).multiplyScalar(0.55), 'bretter'], ...[-1, 1].map(s => [new THREE.BoxGeometry(5.4, 0.3, 0.1).rotateZ(s * 0.78).translate(0, 2.3, 8.12), '#fbf7ea'])];
  const halle = () => stelle(verschmelze([[box(11, 8.5, 16, 0, 1.25, 0), H.wand, hw], [giebel(11, 16, 5.5, 4), H.wand, hw], ...[-1, 1].map(s => [new THREE.BoxGeometry(7.4, 0.3, 17).translate(s * 3.7, 0, 0).rotateZ(-s * Math.atan2(4, 5.5)).translate(0, 9.65, 0), H.dach, hd]), ...tor]), sx, sz, Math.atan2(-f.dz, f.dx), 5.5, 8, 9, { h: 5.5, first: 4, wand: H.wand, dach: H.dach, name: H.name });
  belegt.push({ x: sx, z: sz, r: 10 }, { x: 95, z: 62, r: 6 });
  for (const [n, takt] of D.strassen ?? []) { const s = STRASSEN[n].stellen; zeile(s, 12, s.length - 12, takt); }
  halle();
  // Turm auf dem Hügel
  const M = T.turm, turm = stelle(verschmelze(turmGeo(M, T.muster.turm)), 95, 62, 3.6, 2.9, 2.9, 14, { rund: true, h: 12, wand: M.wand, dach: M.dach, rotor: M.rotor, name: M.name });
  if (!ROTOR[M.rotor]) return { bauten };
  const fluegel = new THREE.Mesh(verschmelze(ROTOR[M.rotor]()), stoff);
  fluegel.position.set(0, 10.6, 3.6); fluegel.castShadow = true; turm.add(fluegel);
  return { fluegel, bauten };
}

// ---------- Leitpfosten, Laternen, Fahnen ----------
function reihe(szene, [form, takt, neben, ab = 95, farben], belegt) {
  const p = (farben ?? [undefined]).map(() => []); let nr = 0;
  for (const s of STRASSEN) if (s.art === 'asphalt') s.stellen.forEach((q, i) => {
    if (i % takt) return;
    for (const v of [-1, 1]) {
      const a = (s.breite / 2 + neben) * v, x = q.x - q.dz * a, z = q.z + q.dx * a;
      if (abstandStrasse(x, z) > 0.7 && Math.hypot(x, z) > ab && !belegt.some(b => Math.hypot(b.x - x, b.z - z) < b.r * 0.8)) p[nr++ % p.length].push({ x, y: bodenHoehe(x, z), z, w: Math.atan2(q.dx, q.dz) + (v > 0 ? 0 : Math.PI) });
    }
  });
  p.forEach((l, i) => instanzen(szene, gestalt(form, farben?.[i]), l));
}

// ---------- Himmel ----------
function himmel(szene, T) {
  const g = new THREE.SphereGeometry(1400, 24, 16), p = g.attributes.position, col = [];
  const oben = farbe(T.himmel[0]), unten = farbe(T.himmel[1]), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.copy(unten).lerp(oben, weich(0.02, 0.6, p.getY(i) / 1400)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const kuppel = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  szene.add(kuppel);
  if (T.id === 'weltraum' || T.sterne) {
    const r = zufall(6), p = [];
    for (let i = 0; i < 2200; i++) { const a = r() * 6.3, h = Math.asin(r() * 1.1 - 0.1); p.push(Math.sin(a) * Math.cos(h) * 1300, Math.sin(h) * 1300, Math.cos(a) * Math.cos(h) * 1300); }
    const s = new THREE.BufferGeometry(); s.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    kuppel.add(new THREE.Points(s, new THREE.PointsMaterial({ color: '#ffffff', size: 2.2, sizeAttenuation: false, fog: false })));
  }
  if (!T.wolken) return { kuppel };
  const r = zufall(77), wolken = [];
  const wolke = verschmelze([[klumpen(9, 0, 0, 0, 1), '#fff'], [klumpen(7, 9, -1, 2, 2), '#fff'], [klumpen(6.5, -9, -1.5, -1, 3), '#fff'], [klumpen(5, 3, 2, 6, 4), '#fff'], [klumpen(4.5, 16, -2, 0, 5), '#fff']]);
  for (let i = 0; i < 26; i++) wolken.push({ x: (r() - 0.5) * 1300, y: 150 + r() * 70, z: (r() - 0.5) * 1300, w: r() * 6, s: 0.9 + r() * 1.6 });
  const m = kachel(szene, wolke, new THREE.MeshStandardMaterial({ color: T.wolken, emissive: farbe(T.wolken).multiply(farbe('#a9c4d6')), emissiveIntensity: 0.55, roughness: 1, fog: false }), wolken);
  m.castShadow = m.receiveShadow = false;
  return { kuppel, wolken: m };
}

/** Spiegelbild für Lack und Chrom: heller Himmel mit zwei weichen Lampen. */
export function umgebung(renderer) {
  const s = new THREE.Scene(), kugel = new THREE.SphereGeometry(50, 24, 16), p = kugel.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 50; y < 0 ? c.set('#33363c').lerp(farbe('#a8a394'), weich(-0.1, -0.7, y)) : c.set('#e9f5fb').lerp(farbe('#5aa3df'), weich(0, 0.7, y)); col.push(c.r, c.g, c.b); }
  kugel.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  s.add(new THREE.Mesh(kugel, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  for (const [x, z] of [[18, 10], [-20, -8]]) { const l = new THREE.Mesh(new THREE.BoxGeometry(14, 1, 7), new THREE.MeshBasicMaterial({ color: new THREE.Color(6, 6, 5.6) })); l.position.set(x, 28, z); s.add(l); }
  const pm = new THREE.PMREMGenerator(renderer), t = pm.fromScene(s, 0.03).texture;
  pm.dispose();
  return t;
}

/** Baut die Welt T in die Gruppe szene. Vorher muss praege(T.relief) das Gelände geformt haben. */
export function baueWelt(szene, hindernisse, T, bahn, gewoelbe, parcours, ketten) {
  const belegt = [...gewoelbe.belegt(), ...parcours.belegt(), ...ketten.map(k => ({ x: k.x, z: k.z, r: k.r + 1 }))]; for (const w of gewoelbe.portale()) hindernisse.dazu(w);
  szene.add(boden(T.boden, T.muster, gewoelbe), strassen(T.strasse, T.muster), rampen(), looping(hindernisse, T.strasse.bahn));
  const { fluegel, bauten } = dorf(szene, hindernisse, belegt, T), { kuppel, wolken } = himmel(szene, T);
  const bewegt = schmuecke({ szene, hindernisse, belegt, kuppel, bahn, frei: freieBahn }, T);
  bewegt.push(...baueGewoelbe(szene, gewoelbe, T));
  bepflanzen(szene, hindernisse, belegt, T.pflanzen);
  if (T.reihe) reihe(szene, T.reihe, belegt);
  const S = T.see, see = new THREE.Mesh(new THREE.CircleGeometry(SEE.r + (S.eis ? 12 : 26), 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: S.farbe, emissive: S.leuchtet ? S.farbe : '#000000', emissiveIntensity: S.leuchtet ?? 0, side: THREE.DoubleSide, roughness: S.dick ? 0.6 : S.eis ? 0.05 : 0.12, metalness: S.dick ? 0 : 0.2, envMapIntensity: S.dick ? 0.3 : 1, transparent: !S.dick, opacity: S.dick ? 1 : S.eis ? 0.8 : 0.86, polygonOffset: true, polygonOffsetFactor: -1 }));
  see.position.set(SEE.x, SEE.y + 0.03, SEE.z); see.receiveShadow = true; if (!S.keine) szene.add(see);
  if (T.meer) { const m = new THREE.Mesh(new THREE.RingGeometry(MEER.ab, 1390, 72).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: T.meer, roughness: 0.15, metalness: 0.2 })); m.position.y = MEER.y; szene.add(m); }
  // Pflanzen auf dem Grund, wo man tauchen kann
  if (!S.eis && T.umwelt.see !== 'heiss') {
    const r = zufall(57), l = [[], [], []];
    for (let i = 0; i < 110; i++) { const a = r() * 6.3, d = Math.sqrt(r()) * SEE.r * 0.72, x = SEE.x + Math.sin(a) * d, z = SEE.z + Math.cos(a) * d, y = bodenHoehe(x, z); if (y < SEE.y - 3) l[i % 4 === 0 ? 1 : i % 9 === 1 ? 2 : 0].push({ x, y: y - 0.1, z, w: a * 7, s: 0.6 + r() * 0.7 }); }
    [['seegras', '#2f9a58'], ['koralle', '#ff6f61'], ['stein', '#7d929a']].forEach(([n, f], i) => instanzen(szene, gestalt(n, f), l[i], false));
  }
  const klar = see.material.opacity; let nass = false;
  return {
    bauten, schaustuecke: belegt.filter(b => b.deko),
    aktualisiere(dt, zeit, kamera, fahrzeug) {
      // Beim Tauchen wird die Oberfläche durchsichtig, damit man das Auto sieht
      if (nass !== !!fahrzeug.tauch) { nass = !nass; Object.assign(see.material, { transparent: nass || !S.dick, opacity: nass ? 0.5 : klar, needsUpdate: true }); }
      if (fluegel) fluegel.rotation.z -= dt * (T.turm.rotor === 'riesenrad' ? 0.25 : 0.7);
      if (!S.eis) see.position.y = SEE.y + Math.sin(zeit * 0.8) * 0.05;
      kuppel.position.copy(kamera.position);
      if (wolken) wolken.position.x = Math.sin(zeit * 0.01) * 80;
      for (const f of bewegt) f(dt, zeit, kamera, fahrzeug);
    },
  };
}

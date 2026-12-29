// Sichtbare Landschaft: Boden, Straßen, See, Bäume, Dorf, Himmel. Meldet Hindernisse an die Fahrphysik.
import * as THREE from '../lib/three.module.js';
import { RASTER, STRASSEN, RAMPEN, LOOPING, loopingSpur, SEE, ZELLE, bodenHoehe, abstandStrasse, rauschen, zufall, misch, weich } from './gelaende.js';

const farbe = f => new THREE.Color(f);

/** Mehrere einfarbige Körper zu einem Netz mit Eckfarben zusammenfassen. */
function verschmelze(teile) {
  const pos = [], nor = [], col = [];
  for (const [geo, f] of teile) {
    const g = geo.index ? geo.toNonIndexed() : geo, c = farbe(f);
    pos.push(...g.attributes.position.array); nor.push(...g.attributes.normal.array);
    for (let i = 0; i < g.attributes.position.count; i++) col.push(c.r, c.g, c.b);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}
const eckig = (flach = true) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.9, flatShading: flach });
const box = (w, h, d, x = 0, y = 0, z = 0) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);

// ---------- Boden ----------
function boden() {
  const { N, hoehen, strassenAbstand, weltX } = RASTER, B = N + 1;
  const pos = new Float32Array(B * B * 3), col = new Float32Array(B * B * 3), idx = new Uint32Array(N * N * 6);
  const wiese = farbe('#6fb23c'), hell = farbe('#a3cc4e'), dunkel = farbe('#47902f'), fels = farbe('#8d8578'), schnee = farbe('#f6fafc'), sand = farbe('#e6d49a'), c = new THREE.Color();
  for (let k = 0; k < B; k++) for (let i = 0; i < B; i++) {
    const j = k * B + i, x = weltX(i), z = weltX(k), y = hoehen[j];
    pos.set([x, y, z], j * 3);
    const sx = hoehen[k * B + Math.min(N, i + 1)] - hoehen[k * B + Math.max(0, i - 1)], sz = hoehen[Math.min(N, k + 1) * B + i] - hoehen[Math.max(0, k - 1) * B + i];
    const steil = Math.hypot(sx, sz) / (2 * ZELLE), n = rauschen(x / 38, z / 38), m = rauschen(x / 7, z / 7);
    c.copy(wiese).lerp(n > 0 ? hell : dunkel, Math.min(1, Math.abs(n) * 1.5)).offsetHSL(0, 0, m * 0.025);
    c.lerp(fels, weich(0.6, 0.95, steil + m * 0.1));
    c.lerp(schnee, weich(62, 74, y + m * 6));
    c.lerp(sand, weich(1.9, 0.9, y - SEE.y) * weich(SEE.r + 30, SEE.r + 12, Math.hypot(x - SEE.x, z - SEE.z)));
    c.lerp(farbe('#b7a56c'), 0.6 * weich(2.2, 0, strassenAbstand[j]));
    col.set([c.r, c.g, c.b], j * 3);
  }
  let o = 0;
  for (let k = 0; k < N; k++) for (let i = 0; i < N; i++) { const a = k * B + i, b = a + 1, d = a + B, e = d + 1; idx.set([a, d, b, b, d, e], o); o += 6; }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }));
  m.receiveShadow = true;
  return m;
}

// ---------- Straßen ----------
function strassenBild(art) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const k = c.getContext('2d'), r = zufall(5);
  k.fillStyle = art === 'erde' ? '#b48a58' : '#565a60'; k.fillRect(0, 0, 256, 512);
  for (let i = 0; i < 5000; i++) { k.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${r() * 0.07})`; k.fillRect(r() * 256, r() * 512, 2 + r() * 3, 2 + r() * 3); }
  if (art === 'erde') {
    k.fillStyle = 'rgba(90,60,30,.28)'; k.fillRect(48, 0, 42, 512); k.fillRect(166, 0, 42, 512);
    k.fillStyle = 'rgba(110,160,60,.55)'; for (let i = 0; i < 260; i++) k.fillRect(112 + r() * 30, r() * 512, 4, 9);
  } else if (art === 'bahn') {
    k.fillStyle = '#ff6a13'; k.fillRect(0, 0, 256, 512);
    k.fillStyle = 'rgba(160,50,0,.35)'; for (const x of [36, 88, 160, 212]) k.fillRect(x, 0, 8, 512);
    k.fillStyle = '#1a55c8'; k.fillRect(0, 0, 14, 512); k.fillRect(242, 0, 14, 512);
    k.fillStyle = '#ffd23c'; k.fillRect(122, 0, 12, 270);
  } else {
    k.fillStyle = '#f4f4ee'; k.fillRect(12, 0, 7, 512); k.fillRect(237, 0, 7, 512); k.fillRect(125, 0, 6, 270);
  }
  const t = new THREE.CanvasTexture(c); t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
function strassen() {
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
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: strassenBild(s.art), roughness: 0.95, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 - (STRASSEN.length - nr), polygonOffsetUnits: -2 }));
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
function looping(hindernisse) {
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
  band([[-b, 0], [b, 0]], lack('#ff6a13'));
  band([[-0.35, 0.02], [0.35, 0.02]], lack('#ffd23c'));
  for (const k of [-1, 1]) band([[k * b, -0.25], [k * b, 0.45], [k * (b + 0.22), 0.45], [k * (b + 0.22), -0.25], [k * b, -0.25]], lack('#1a55c8'));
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
/** Gleiche Körper vielfach zeichnen; in Kacheln, damit alles außerhalb des Bildes wegfällt. */
function instanzen(szene, geo, plaetze, schatten = true) {
  const kacheln = Map.groupBy ? Map.groupBy(plaetze, p => Math.floor(p.x / 150) * 100 + Math.floor(p.z / 150)) : new Map([[0, plaetze]]), stoff = eckig();
  for (const liste of kacheln.values()) kachel(szene, geo, stoff, liste).castShadow = schatten;
}
function kachel(szene, geo, stoff, plaetze) {
  const m = new THREE.InstancedMesh(geo, stoff, plaetze.length), d = new THREE.Object3D(), c = new THREE.Color();
  plaetze.forEach((p, i) => {
    d.position.set(p.x, p.y, p.z); d.rotation.set(0, p.w ?? 0, 0); d.scale.setScalar(p.s ?? 1); d.updateMatrix(); m.setMatrixAt(i, d.matrix);
    m.setColorAt(i, c.setScalar(p.hell ?? 1));
  });
  m.castShadow = m.receiveShadow = true; m.computeBoundingSphere(); szene.add(m);
  return m;
}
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
const kegel = (r, h, y) => new THREE.ConeGeometry(r, h, 8).translate(0, y, 0);
const klumpen = (r, x, y, z, saat) => verwackelt(new THREE.IcosahedronGeometry(r, 1), 0.25, saat).translate(x, y, z);

const TANNE = () => verschmelze([[new THREE.CylinderGeometry(0.25, 0.35, 1.6, 6).translate(0, 0.6, 0), '#6d4a2c'], [kegel(2.1, 3.2, 2.7), '#2c6e3a'], [kegel(1.65, 2.8, 4.3), '#337a41'], [kegel(1.1, 2.4, 5.8), '#3d8a4a']]);
const LAUB = () => verschmelze([[new THREE.CylinderGeometry(0.28, 0.42, 3, 6).translate(0, 1.2, 0), '#7a5635'], [klumpen(1.9, 0, 4.1, 0, 1), '#5da534'], [klumpen(1.3, 1.2, 3.4, 0.5, 2), '#549a30'], [klumpen(1.25, -1, 3.5, -0.7, 3), '#69b23d']]);
const BUSCH = () => verschmelze([[klumpen(0.9, 0, 0.45, 0, 4), '#4f9434'], [klumpen(0.65, 0.8, 0.3, 0.2, 5), '#5ca23a']]);
const STEIN = () => verschmelze([[verwackelt(new THREE.DodecahedronGeometry(1, 0), 0.4, 8).scale(1.2, 0.8, 1).translate(0, 0.35, 0), '#99958c']]);
const BLUME = () => verschmelze([[box(0.05, 0.5, 0.05, 0, 0.25, 0), '#4d8f2f'], [new THREE.OctahedronGeometry(0.17).translate(0, 0.55, 0), '#ffffff'], [box(0.05, 0.4, 0.05, 0.4, 0.2, 0.3), '#4d8f2f'], [new THREE.OctahedronGeometry(0.15).translate(0.4, 0.45, 0.3), '#ffd84a'], [box(0.05, 0.45, 0.05, -0.3, 0.2, 0.35), '#4d8f2f'], [new THREE.OctahedronGeometry(0.16).translate(-0.3, 0.5, 0.35), '#ff7a9c']]);

function bepflanzen(szene, hindernisse, belegt) {
  const r = zufall(42), sorten = { tanne: [], laub: [], busch: [], stein: [], blume: [] };
  const frei = (x, z, luft) => abstandStrasse(x, z) > luft
    && Math.hypot(x - SEE.x, z - SEE.z) > SEE.r + 14
    && Math.hypot(x - LOOPING.x, z - LOOPING.z) > 20
    && RAMPEN.every(p => { // Anfahrt und Flugbahn der Rampen frei halten
      const dx = x - p.x, dz = z - p.z, l = dx * Math.sin(p.w) + dz * Math.cos(p.w), q = dx * Math.cos(p.w) - dz * Math.sin(p.w);
      return l < -35 || l > 95 || Math.abs(q) > 12;
    })
    && belegt.every(b => Math.hypot(x - b.x, z - b.z) > b.r + luft);
  const pflanze = (sorte, n, luft, wo, gr) => {
    for (let i = 0, v = 0; i < n && v < n * 30; v++) {
      const x = (r() - 0.5) * 860, z = (r() - 0.5) * 860, R = Math.hypot(x, z);
      if (R > 440 || !frei(x, z, luft) || !wo(x, z, R)) continue;
      const s = misch(gr[0], gr[1], r()), y = bodenHoehe(x, z) - 0.12 * s;
      if (y > 60) continue;
      sorten[sorte].push({ x, y, z, w: r() * 6.3, s, hell: 0.85 + r() * 0.3 }); i++;
      if (sorte === 'tanne' || sorte === 'laub') hindernisse.dazu({ x, z, r: 0.4 * s, oben: y + 5 * s });
      if (sorte === 'stein' && s > 0.9) hindernisse.dazu({ x, z, r: 0.9 * s, oben: y + 0.9 * s });
    }
  };
  const wald = (x, z) => rauschen(x / 75 + 20, z / 75 + 4);
  pflanze('tanne', 750, 4.5, (x, z, R) => wald(x, z) > 0.12 || R > 385, [0.8, 1.7]);
  pflanze('laub', 330, 4.5, (x, z, R) => wald(x, z) < 0.05 && wald(x, z) > -0.35 && R < 380, [0.8, 1.5]);
  pflanze('busch', 420, 2, (x, z, R) => R < 380, [0.45, 1]);
  pflanze('stein', 170, 2.5, (x, z, R) => R > 60, [0.4, 1.9]);
  pflanze('blume', 900, 1.2, (x, z, R) => wald(x, z) < 0 && R < 370, [0.8, 1.5]);
  instanzen(szene, TANNE(), sorten.tanne); instanzen(szene, LAUB(), sorten.laub); instanzen(szene, BUSCH(), sorten.busch);
  instanzen(szene, STEIN(), sorten.stein); instanzen(szene, BLUME(), sorten.blume, false);
}

// ---------- Dorf ----------
/** Prisma mit Giebel: b breit, t tief, Traufe bei y0, First h höher. */
function giebel(b, t, y0, h) {
  const f = new THREE.Shape([new THREE.Vector2(-b / 2, 0), new THREE.Vector2(b / 2, 0), new THREE.Vector2(0, h)]);
  return new THREE.ExtrudeGeometry(f, { depth: t, bevelEnabled: false }).translate(0, y0, -t / 2);
}
function hausGeo({ b, t, h, wand, dach, kamin = true }) {
  const g = [[box(b, h + 3, t, 0, (h - 3) / 2, 0), wand], [giebel(b, t, h, b * 0.42), wand], [box(b + 0.2, 0.5, t + 0.2, 0, 0.2, 0), '#8c8478']];
  const L = Math.hypot(b / 2, b * 0.42) + 0.7, wi = Math.atan2(b * 0.42, b / 2);
  for (const s of [-1, 1]) g.push([new THREE.BoxGeometry(L, 0.28, t + 1.2).translate(s * L / 2, 0, 0).rotateZ(-s * wi).translate(0, h + b * 0.42 + 0.12, 0), dach]);
  // Vorderseite zeigt nach +z
  g.push([box(1.3, 2.3, 0.14, 0, 1.4, t / 2), '#7b4a2a'], [box(1.7, 2.6, 0.08, 0, 1.45, t / 2), '#fbf7ea']);
  const fenster = (x, y, z, quer) => { g.push([quer ? box(0.1, 1.4, 1.5, x, y, z) : box(1.5, 1.4, 0.1, x, y, z), '#fbf7ea'], [quer ? box(0.16, 1.1, 1.2, x, y, z) : box(1.2, 1.1, 0.16, x, y, z), '#4c7f9e']); };
  for (const z of [t / 2, -t / 2]) for (const x of [-b * 0.32, b * 0.32]) for (let y = 2; y < h - 0.6; y += 2.9) fenster(x, y, z);
  for (const x of [b / 2, -b / 2]) for (const z of [-t * 0.25, t * 0.25]) fenster(x, 2, z, true);
  if (kamin) g.push([box(0.8, 2.6, 0.8, b * 0.24, h + b * 0.36, -t * 0.2), '#a4553c']);
  return g;
}
function dorf(szene, hindernisse, belegt) {
  const r = zufall(11), strasse = STRASSEN[1].stellen, mitte = strasse.reduce((a, q, i) => Math.hypot(q.x, q.z) < Math.hypot(strasse[a].x, strasse[a].z) ? i : a, 0);
  const waende = ['#f3e3c0', '#f0b98a', '#cfe0e6', '#f7d774', '#e9a59a', '#dfe7c9', '#ffffff'], daecher = ['#b5482f', '#8e3b2c', '#c96a38', '#5d6470'];
  const stoff = eckig();
  const bauten = [];        // Baupläne für haeuser.js: Risse und Einsturz
  const stelle = (geo, x, z, w, hx, hz, oben, plan) => {
    const y = bodenHoehe(x, z), m = new THREE.Mesh(geo, stoff);
    m.position.set(x, y, z); m.rotation.y = w; m.castShadow = m.receiveShadow = true; szene.add(m);
    const hindernis = { x, z, w, hx, hz, oben: y + oben };
    hindernisse.dazu(hindernis); bauten.push({ x, y, z, w, b: hx * 2, t: hz * 2, ...plan, netz: m, hindernis }); belegt.push({ x, z, r: Math.hypot(hx, hz) });
    return m;
  };
  let nr = 0;
  for (const seite of [-1, 1]) for (let i = mitte - 42; i <= mitte + 42; i += 11) {
    const q = strasse[i], b = 8 + r() * 3, t = 7 + r() * 3, h = r() > 0.5 ? 6 : 3.4, ab = 4.5 + 6 + t / 2 + r() * 3;
    const x = q.x - q.dz * seite * ab, z = q.z + q.dx * seite * ab;
    if (abstandStrasse(x, z) < Math.max(b, t) / 2 + 3 || belegt.some(o => Math.hypot(o.x - x, o.z - z) < o.r + b * 0.72)) continue;
    const w = Math.atan2(q.dz * seite, -q.dx * seite);                 // Tür zur Straße
    const plan = { b, t, h, wand: waende[nr % waende.length], dach: daecher[Math.floor(r() * 4)] };
    stelle(verschmelze(hausGeo(plan)), x, z, w, b / 2, t / 2, h + 3, { ...plan, first: b * 0.42, fenster: true, name: 'Das Haus' }); nr++;
  }
  // Scheune am Feldweg
  const f = STRASSEN[2].stellen[62], sx = f.x + f.dz * 17, sz = f.z - f.dx * 17;
  const tor = [[box(4.4, 4.4, 0.16, 0, 2.4, 8), '#fbf7ea'], [box(4, 4.1, 0.2, 0, 2.3, 8), '#8c2f22'], ...[-1, 1].map(s => [new THREE.BoxGeometry(5.4, 0.3, 0.1).rotateZ(s * 0.78).translate(0, 2.3, 8.12), '#fbf7ea'])];
  stelle(verschmelze([[box(11, 8.5, 16, 0, 1.25, 0), '#b23a2a'], [giebel(11, 16, 5.5, 4), '#b23a2a'], ...[-1, 1].map(s => [new THREE.BoxGeometry(7.4, 0.3, 17).translate(s * 3.7, 0, 0).rotateZ(-s * Math.atan2(4, 5.5)).translate(0, 9.65, 0), '#5d6470']), ...tor]), sx, sz, Math.atan2(-f.dz, f.dx), 5.5, 8, 9, { h: 5.5, first: 4, wand: '#b23a2a', dach: '#5d6470', name: 'Die Scheune' });
  // Windmühle auf dem Hügel
  const mx = 95, mz = 62, muehle = stelle(verschmelze([[new THREE.CylinderGeometry(2.4, 3.8, 14, 10).translate(0, 5, 0), '#fbf3e0'], [kegel(3, 3, 13.4), '#b5482f'], [box(1.4, 2.4, 0.4, 0, 1.2, 3.6), '#7b4a2a'], [box(0.9, 0.9, 0.3, 0, 7, 2.95), '#4c7f9e']]), mx, mz, 3.6, 2.9, 2.9, 14, { rund: true, h: 12, wand: '#fbf3e0', dach: '#b5482f', name: 'Die Windmühle' });
  const fluegel = new THREE.Mesh(verschmelze([[box(0.7, 0.7, 1.6, 0, 0, -0.4), '#6d4a2c'], ...[0, 1, 2, 3].flatMap(i => [[box(0.22, 8, 0.2, 0, 4, 0).rotateZ(i * Math.PI / 2), '#6d4a2c'], [box(1.5, 6.2, 0.07, 0.8, 4.8, 0).rotateZ(i * Math.PI / 2), i % 2 ? '#e2532f' : '#fffaf0']])]), stoff);
  fluegel.position.set(0, 10.6, 3.6); fluegel.castShadow = true; muehle.add(fluegel);
  return { fluegel, bauten };
}

// ---------- Leitpfosten ----------
function pfosten(szene) {
  const p = [];
  for (const s of STRASSEN) if (s.art === 'asphalt') s.stellen.forEach((q, i) => {
    if (i % 12) return;
    for (const v of [-1, 1]) {
      const a = (s.breite / 2 + 1.2) * v, x = q.x - q.dz * a, z = q.z + q.dx * a;
      if (abstandStrasse(x, z) > 0.7 && Math.hypot(x, z) > 95) p.push({ x, y: bodenHoehe(x, z), z, w: Math.atan2(q.dx, q.dz) });
    }
  });
  instanzen(szene, verschmelze([[box(0.18, 1, 0.12, 0, 0.5, 0), '#fafafa'], [box(0.19, 0.2, 0.13, 0, 0.78, 0), '#222222'], [box(0.08, 0.1, 0.15, 0, 0.78, 0), '#ff7a1a']]), p);
}

// ---------- Himmel ----------
function himmel(szene) {
  const g = new THREE.SphereGeometry(1400, 24, 16), p = g.attributes.position, col = [];
  const unten = farbe('#cdeafa'), oben = farbe('#2583e0'), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) { c.copy(unten).lerp(oben, weich(0.02, 0.6, p.getY(i) / 1400)); col.push(c.r, c.g, c.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  const kuppel = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  szene.add(kuppel);
  const r = zufall(77), wolken = [];
  const wolke = verschmelze([[klumpen(9, 0, 0, 0, 1), '#fff'], [klumpen(7, 9, -1, 2, 2), '#fff'], [klumpen(6.5, -9, -1.5, -1, 3), '#fff'], [klumpen(5, 3, 2, 6, 4), '#fff'], [klumpen(4.5, 16, -2, 0, 5), '#fff']]);
  for (let i = 0; i < 26; i++) wolken.push({ x: (r() - 0.5) * 1300, y: 150 + r() * 70, z: (r() - 0.5) * 1300, w: r() * 6, s: 0.9 + r() * 1.6 });
  const m = kachel(szene, wolke, new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: '#a9c4d6', emissiveIntensity: 0.55, roughness: 1, fog: false }), wolken);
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

export function baueWelt(szene, hindernisse) {
  const belegt = [];
  szene.add(boden(), strassen(), rampen(), looping(hindernisse));
  const { fluegel, bauten } = dorf(szene, hindernisse, belegt);
  bepflanzen(szene, hindernisse, belegt);
  pfosten(szene);
  const see = new THREE.Mesh(new THREE.CircleGeometry(SEE.r + 26, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#2f9fc4', roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.86 }));
  see.position.set(SEE.x, SEE.y, SEE.z); see.receiveShadow = true; szene.add(see);
  const { kuppel, wolken } = himmel(szene);
  return {
    bauten,
    aktualisiere(dt, zeit, kamera) {
      fluegel.rotation.z -= dt * 0.7;
      see.position.y = SEE.y + Math.sin(zeit * 0.8) * 0.05;
      kuppel.position.copy(kamera.position);
      wolken.position.x = Math.sin(zeit * 0.01) * 80;
    },
  };
}

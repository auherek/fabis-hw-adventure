// Baut aus einem Bauplan (autos.js) ein 3D-Auto. Karosserie und Kabine entstehen aus
// Querschnitten, die entlang der Längsachse aufgereiht und verbunden werden.
import * as THREE from '../lib/three.module.js';
import { klemm, misch, weich } from './gelaende.js';
import { ZEICHNER } from './aufdrucke.js';

/** Wert aus einer Punktliste [[z, wert], ...]; leicht verrundet. */
function kurve(liste, z, rund = 0.06) {
  const roh = q => {
    if (q <= liste[0][0]) return liste[0][1];
    for (let i = 1; i < liste.length; i++) if (q <= liste[i][0]) {
      const [a, va] = liste[i - 1], [b, vb] = liste[i];
      return misch(va, vb, (q - a) / (b - a || 1));
    }
    return liste.at(-1)[1];
  };
  return (roh(z - rund) + roh(z - rund / 2) + roh(z) + roh(z + rund / 2) + roh(z + rund)) / 5;
}

function stellen(von, bis, extra, abstand = 0.07) {
  const s = [];
  const n = Math.ceil((bis - von) / abstand);
  for (let i = 0; i <= n; i++) s.push(misch(von, bis, i / n));
  for (const e of extra) if (e > von && e < bis) s.push(e);
  s.sort((a, b) => a - b);
  return s.filter((v, i) => i === 0 || v - s[i - 1] > 1e-4);
}

/**
 * Netz aus Querschnitten. schnitt(z) liefert die Punkte [x, y] der linken Hälfte von unten außen
 * bis oben Mitte, stoff(streifen, zMitte, a, b) den Materialindex. Die rechte Hälfte wird gespiegelt.
 */
function huelle(zs, schnitt, stoff, anzahl) {
  const pos = [], schnitte = zs.map(schnitt), M = schnitte[0].length, breit = 2 * M - 1;
  schnitte.forEach((p, i) => {
    for (let j = 0; j < M; j++) pos.push(p[j][0], p[j][1], zs[i]);
    for (let j = M - 2; j >= 0; j--) pos.push(-p[j][0], p[j][1], zs[i]);
  });
  const listen = Array.from({ length: anzahl }, () => []);
  for (let i = 0; i < zs.length - 1; i++) for (let j = 0; j < breit - 1; j++) {
    const halb = Math.min(j, breit - 2 - j);
    const a = i * breit + j, b = a + 1, c = a + breit, d = c + 1;
    listen[stoff(halb, (zs[i] + zs[i + 1]) / 2, schnitte[i], schnitte[i + 1])].push(a, b, c, b, d, c);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(listen.flat());
  let start = 0;
  listen.forEach((l, i) => { geo.addGroup(start, l.length, i); start += l.length; });
  geo.computeVertexNormals();
  return geo;
}

/** Ebene Fläche, die einen Querschnitt vorn oder hinten verschließt. */
function deckel(punkte, z, vorn) {
  const rand = [...punkte, ...punkte.slice(0, -1).reverse().map(([x, y]) => [-x, y])];
  const pos = [0, (punkte[0][1] + punkte.at(-1)[1]) / 2, z], idx = [];
  rand.forEach(([x, y]) => pos.push(x, y, z));
  for (let i = 1; i <= rand.length; i++) { const k = i % rand.length + 1; vorn ? idx.push(0, i, k) : idx.push(0, k, i); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return geo;
}

const FORM = [[0, 0.93], [0.12, 0.975], [0.45, 1], [0.75, 0.985], [0.92, 0.95], [1, 0.89]]; // Höhe 0..1 → Breite

/** Radradius vorn oder hinten; vorn darf kleiner sein. */
const radR = (plan, vorn) => vorn ? plan.raeder.rVorn ?? plan.raeder.r : plan.raeder.r;
/** Höhe der Oberseite in der Automitte, also ohne die Kotflügel links und rechts. */
const mitteY = (plan, z) => kurve(plan.profil, z) - (plan.mulde ? kurve(plan.mulde, z) : 0);

/** Maße des Querschnitts bei z. Zu den Enden hin wird er kleiner: runde Kanten wie aus dem Druckguss. */
function querschnitt(plan, z) {
  const { profil, breite, unten } = plan, z0 = profil[0][0], z1 = profil.at(-1)[0];
  const d = klemm(1 - Math.min(z - z0, z1 - z) / 0.14, 0, 1), k = 1 - Math.sqrt(1 - d * d * 0.98);
  const w = kurve(breite, z, 0.15) - 0.11 * k, oben = kurve(profil, z) - 0.09 * k, basis = unten + 0.07 * k;
  const tief = plan.mulde ? Math.max(0, kurve(plan.mulde, z)) : 0;
  return {
    w, oben, basis,
    seite: y => w * kurve(FORM, klemm((y - basis) / (oben - basis), 0, 1), 0),
    deckel: x => { const t = Math.abs(x) / (w * 0.89); return oben + 0.025 * (1 - t * t) - tief * (1 - weich(0.42, 0.8, t)); },
  };
}

/** Bild, das sich der Karosserie anpasst: art 'seite' (links und rechts) oder 'oben'. */
function aufdruck(plan, a) {
  if (a.art === 'heck') {
    const c = document.createElement('canvas'), [b, h] = a.gr; c.width = b * 600; c.height = h * 600; ZEICHNER[a.bild](c.getContext('2d'));
    const bild = new THREE.CanvasTexture(c); bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 8;
    const n = new THREE.Mesh(new THREE.PlaneGeometry(b, h).rotateY(Math.PI), new THREE.MeshStandardMaterial({ map: bild, transparent: true, alphaTest: 0.05, roughness: 0.45, polygonOffset: true, polygonOffsetFactor: -2 }));
    n.position.set(0, a.y, a.z); return [n];
  }
  const [x0, x1] = a.x, [y0, y1] = a.y, { mitte, null: nul, m } = a.mass, netze = [];
  for (const s of a.art === 'oben' ? [1] : [1, -1]) {
    const c = document.createElement('canvas'); c.width = x1 - x0; c.height = y1 - y0;
    const k = c.getContext('2d'); k.translate(-x0, -y0);
    const text = (t, x, y, schrift, farbe, breite) => { k.save(); k.translate(x, y); k.scale(s, 1); k.font = schrift; k.fillStyle = farbe; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(t, 0, 0, breite); k.restore(); };
    ZEICHNER[a.bild](k, text);
    const bild = new THREE.CanvasTexture(c); bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 8;
    const A = Math.ceil((x1 - x0) / m / 0.05), B = a.art === 'oben' ? 40 : 16, pos = [], uv = [], idx = [];
    for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) {
      const px = misch(x0, x1, i / A), py = misch(y0, y1, j / B), q = querschnitt(plan, (mitte - px) / m);
      if (a.art === 'oben') { const x = (py - nul) / m; pos.push(x, q.deckel(x) + 0.012, (mitte - px) / m); }
      else { const y = (nul - py) / m; pos.push(s * (q.seite(y) + 0.008), y, (mitte - px) / m); }
      uv.push(i / A, 1 - j / B);
      if (i < A && j < B) { const o = i * (B + 1) + j; idx.push(o, o + 1, o + B + 1, o + 1, o + B + 2, o + B + 1); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    netze.push(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: bild, transparent: true, alphaTest: 0.05, roughness: 0.45, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2 })));
  }
  return netze;
}

/**
 * Weicher Schlauch durch die Punkte [x, y, z, rx, ry]: Rumpf, Beine, Schwanz. Enden sind rund.
 * rx gilt quer, ry hoch (ohne ry kreisrund). Bildkoordinaten: u rundum (oben = 1/4), v längs.
 */
function schlauch(punkte, rund = 20, spiegel = 1) {
  const kurve3 = new THREE.CatmullRomCurve3(punkte.map(p => new THREE.Vector3(p[0] * spiegel, p[1], p[2])), false, 'catmullrom', 0.5);
  const n = punkte.length - 1, fein = n * 8, ringe = [];
  const radius = t => { const i = Math.min(n - 1, Math.floor(t * n)), f = weich(0, 1, t * n - i), a = punkte[i], b = punkte[i + 1]; return [misch(a[3], b[3], f), misch(a[4] ?? a[3], b[4] ?? b[3], f)]; };
  for (const w of [0.05, 0.4, 0.8, 1.2]) ringe.push([0, Math.sin(w), -Math.cos(w)]);
  for (let i = 0; i <= fein; i++) ringe.push([i / fein, 1, 0]);
  for (const w of [1.2, 0.8, 0.4, 0.05]) ringe.push([1, Math.sin(w), Math.cos(w)]);
  const pos = [], uv = [], idx = [], quer = new THREE.Vector3(), hoch = new THREE.Vector3(), ort = new THREE.Vector3();
  ringe.forEach(([t, k, kappe], i) => {
    const r = kurve3.getTangent(t), [rx, ry] = radius(t);
    if (i === 0) { quer.set(0, 1, 0).cross(r); if (quer.length() < 0.2) quer.set(1, 0, 0); }
    quer.addScaledVector(r, -quer.dot(r)).normalize(); hoch.crossVectors(r, quer);
    kurve3.getPoint(t, ort).addScaledVector(r, kappe * Math.min(rx, ry));
    for (let j = 0; j <= rund; j++) {
      const w = 2 * Math.PI * j / rund, c = Math.cos(w) * rx * k, s = Math.sin(w) * ry * k;
      pos.push(ort.x + quer.x * c + hoch.x * s, ort.y + quer.y * c + hoch.y * s, ort.z + quer.z * c + hoch.z * s);
      uv.push(j / rund, i / (ringe.length - 1));
      if (i < ringe.length - 1 && j < rund) { const a = i * (rund + 1) + j, b = a + 1, d = a + rund + 1; idx.push(a, b, d, b, d + 1, d); }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
  const N = geo.attributes.normal, a = new THREE.Vector3(), b = new THREE.Vector3();
  for (let i = 0; i < ringe.length; i++) { // Naht glätten
    const o = i * (rund + 1), e = o + rund; a.fromBufferAttribute(N, o).add(b.fromBufferAttribute(N, e)).normalize(); N.setXYZ(o, a.x, a.y, a.z); N.setXYZ(e, a.x, a.y, a.z);
  }
  return geo;
}

function karosserie(plan, stoffe) {
  const g = new THREE.Group(), { profil, unten, raeder } = plan;
  const z0 = profil[0][0], z1 = profil.at(-1)[0], S = plan.streifen;
  const bogen = [], achsen = [[raeder.vorn, radR(plan, true)], [raeder.hinten, radR(plan, false)]].map(([m, r]) => [m, r, r + 0.05]);
  for (const [m, , R] of achsen) for (let i = 0; i <= 16; i++) bogen.push(m - R * Math.cos(Math.PI * i / 16));
  const schnitt = z => {
    const q = querschnitt(plan, z), { w, oben, basis } = q;
    let yb = basis;
    for (const [m, r, R] of achsen) {
      const t = R * R - (z - m) ** 2;
      if (t > 0) yb = Math.max(yb, r + Math.sqrt(t));
    }
    yb = Math.min(yb, oben - 0.07);
    const p = [];
    for (const [t] of FORM) {
      const y = misch(yb, oben, t);
      p.push([q.seite(y), y]);
    }
    const reihen = plan.mulde ? [0.82, 0.74, 0.67, 0.6, 0.53, 0.46, 0.38, 0.25, 0.12, 0].map(t => t * w) : [w * 0.8, w * 0.55, S ? S.aussen : w * 0.3, S?.innen || w * 0.05, 0];
    for (const x of reihen) p.push([x, q.deckel(x)]);
    return p;
  };
  const erste = FORM.length - 1;
  const zs = stellen(z0, z1, [...bogen, z0 + 0.01, z0 + 0.03, z1 - 0.01, z1 - 0.03]);
  const geo = huelle(zs, schnitt, h => S && (h === erste + 3 || (h > erste + 3 && !S.innen)) ? 1 : 0, 2);
  g.add(new THREE.Mesh(geo, [stoffe.lack, stoffe.streifen]));
  g.add(new THREE.Mesh(deckel(schnitt(z0), z0, false), stoffe.lack), new THREE.Mesh(deckel(schnitt(z1), z1, true), stoffe.lack));
  // dunkler Unterboden, zugleich Innenseite der Radkästen
  const innen = Math.min(plan.werte.spur - raeder.b / 2 - 0.03, 0.8), b0 = raeder.hinten - achsen[1][2] - 0.05, b1 = raeder.vorn + achsen[0][2] + 0.05;
  const h = Math.min(...stellen(b0, b1, []).map(z => mitteY(plan, z))) - 0.08;
  const boden = new THREE.Mesh(new THREE.BoxGeometry(innen * 2, h - unten - 0.02, b1 - b0), stoffe.schwarz);
  boden.position.set(0, (h + unten + 0.02) / 2, (b0 + b1) / 2);
  g.add(boden);
  // Rückwand der Radkästen, damit man unter den Kotflügeln nicht hindurchsieht
  for (const [m, r, R] of achsen) for (const s of [-1, 1]) {
    const wand = new THREE.Mesh(new THREE.CylinderGeometry(R + 0.01, R + 0.01, 0.06, 28).rotateZ(Math.PI / 2), stoffe.schwarz);
    wand.position.set(s * (innen - 0.04), r + 0.08, m); g.add(wand);
  }
  return g;
}

function kabine(plan, stoffe) {
  const { kontur, unten, oben, fenster, heckZu } = plan.kabine, S = plan.streifen;
  const z0 = kontur[0][0], z1 = kontur.at(-1)[0], dach = Math.max(...kontur.map(p => p[1]));
  const kanten = [...kontur.map(p => p[0]), ...fenster.flat()];
  const schnitt = z => {
    const basis = Math.min(mitteY(plan, z), dach) - 0.04, y1 = Math.max(kurve(kontur, z, 0.05), basis + 0.002), H = y1 - basis;
    const w = y => misch(unten, oben, klemm((y - basis) / (dach - basis), 0, 1));
    const p = [];
    for (const t of [0, 0.14, 0.5, 0.84, 0.95]) p.push([w(basis + H * t), basis + H * t]);
    const wo = w(y1);
    p.push([wo * 0.95, y1]);
    for (const x of [wo * 0.86, wo * 0.55, S ? S.aussen : wo * 0.3, S?.innen || wo * 0.05, 0]) p.push([x, y1 + 0.03 * Math.min(1, H * 4) * (1 - (x / wo) ** 2)]);
    return p;
  };
  // 0 = Lack, 1 = Glas, 2 = Streifen
  const stoff = (h, zm, a, b) => {
    const M = a.length, hoch = a[5][1] - a[0][1], steil = Math.abs(kurve(kontur, zm + 0.03, 0) - kurve(kontur, zm - 0.03, 0)) / 0.06 > 0.3;
    if (h === 1 || h === 2) return hoch > 0.2 && fenster.some(([u, v]) => zm > u && zm < v) ? 1 : 0;
    if (h >= 6 && steil && !(heckZu && zm < (z0 + z1) / 2) && hoch > 0.05 && hoch < dach - a[0][1] - 0.015) return 1;
    if (S && (h === 8 || (h > 8 && !S.innen)) && h < M) return 2;
    return 0;
  };
  const g = new THREE.Group(), zs = stellen(z0, z1, kanten, 0.05);
  g.add(new THREE.Mesh(huelle(zs, schnitt, stoff, 3), [stoffe.dach, stoffe.glas, stoffe.streifen]));
  return g;
}

function rad(plan, stoffe, vorn) {
  const { b, art } = plan.raeder, r = radR(plan, vorn), g = new THREE.Group(), h = b / 2;
  const drehen = m => { m.rotation.z = Math.PI / 2; return m; };
  const umriss = [[0.55 * r, -h * 0.8], [0.86 * r, -h], [0.97 * r, -h * 0.8], [r, -h * 0.5], [r, h * 0.5], [0.97 * r, h * 0.8], [0.86 * r, h], [0.55 * r, h * 0.8]];
  g.add(drehen(new THREE.Mesh(new THREE.LatheGeometry(umriss.map(([x, y]) => new THREE.Vector2(x, y)), 32), stoffe.gummi)));
  if (art === 'stollen') {
    const stein = new THREE.BoxGeometry(b * 0.46, 0.1, 0.15);
    for (let i = 0; i < 36; i++) {
      const m = new THREE.Mesh(stein, stoffe.gummi), w = Math.PI * 2 * i / 36;
      m.position.set((i % 2 ? 1 : -1) * b * 0.24, Math.cos(w) * r, Math.sin(w) * r); m.rotation.x = w; g.add(m);
    }
  }
  const rf = r * 0.64;
  g.add(drehen(new THREE.Mesh(new THREE.CylinderGeometry(rf, rf, b * 0.7, 28), stoffe.tief)));
  for (const s of [-1, 1]) {
    const x = s * h * 0.74;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rf * 0.95, rf * 0.09, 8, 28), stoffe.ring);
    ring.rotation.y = Math.PI / 2; ring.position.x = x * 1.06; g.add(ring);
    if (art === 'scheibe') {
      const k = new THREE.Mesh(new THREE.SphereGeometry(rf * 0.9, 24, 12), stoffe.felge); k.scale.x = 0.22; k.position.x = x; g.add(k);
    } else for (let i = 0; i < (art === 'stern' ? 5 : 6); i++) {
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.05, rf * 0.95, rf * 0.26), stoffe.felge), w = Math.PI * 2 * i / (art === 'stern' ? 5 : 6);
      sp.position.set(x, Math.cos(w) * rf * 0.48, Math.sin(w) * rf * 0.48); sp.rotation.x = w; g.add(sp);
    }
    const nabe = new THREE.Mesh(new THREE.SphereGeometry(rf * 0.22, 12, 8), stoffe.chrom); nabe.position.x = x * 1.04; nabe.scale.x = 0.5; g.add(nabe);
  }
  return g;
}

function nummernschild(text) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const k = c.getContext('2d');
  k.fillStyle = '#fff'; k.beginPath(); k.arc(64, 64, 62, 0, 7); k.fill();
  k.fillStyle = '#111'; k.font = '900 92px "Arial Black", Arial, sans-serif'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.fillText(text, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
function markisenBild() {
  const c = document.createElement('canvas'); c.width = 160; c.height = 8;
  const k = c.getContext('2d');
  for (let i = 0; i < 10; i++) { k.fillStyle = i % 2 ? '#ffffff' : '#e8407a'; k.fillRect(i * 16, 0, 16, 8); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

function stoffeFuer(plan) {
  const lack = f => new THREE.MeshPhysicalMaterial({ color: f, roughness: 0.4, metalness: 0, clearcoat: plan.matt ? 0.25 : 0.7, clearcoatRoughness: 0.06 });
  const matt = (f, roughness = 0.7) => new THREE.MeshStandardMaterial({ color: f, roughness });
  const l = lack(plan.lack);
  return {
    lack: l, dach: plan.dach ? lack(plan.dach) : l, streifen: lack(plan.streifen?.farbe ?? plan.lack),
    glas: new THREE.MeshStandardMaterial({ color: plan.glas ?? '#16242e', roughness: 0.06, metalness: plan.glas ? 0.1 : 0.5 }),
    gummi: matt(plan.raeder.reifen ?? '#1b1b1d', plan.raeder.reifen ? 0.55 : 0.9), schwarz: matt('#17181b', 0.6), tief: matt(plan.raeder.tief ?? '#17181b', 0.6),
    felge: new THREE.MeshStandardMaterial({ color: plan.raeder.farbe, roughness: 0.25, metalness: 0.6 }),
    ring: new THREE.MeshStandardMaterial({ color: plan.raeder.ring ?? plan.raeder.farbe, roughness: 0.3, metalness: 0.3 }),
    chrom: new THREE.MeshStandardMaterial({ color: '#e4e8ec', roughness: 0.15, metalness: 1 }),
    licht: new THREE.MeshStandardMaterial({ color: '#fffbe6', emissive: '#fff2c0', emissiveIntensity: 0.6, roughness: 0.2 }),
    ruecklicht: new THREE.MeshStandardMaterial({ color: '#b00010', emissive: '#ff1020', emissiveIntensity: 0.35, roughness: 0.3 }),
    rauchglas: new THREE.MeshStandardMaterial({ color: '#22384a', roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.62, side: THREE.DoubleSide }),
    grau: matt('#85858f', 0.45), orange: matt('#f07a14', 0.45), sonnengelb: matt('#f2b01c', 0.45),
    tuerkis: lack('#0f7d8a'), dunkelblau: matt('#0c2470', 0.5), dunkelrot: matt('#7c0a10', 0.5), rot: matt('#e0342c', 0.4), weiss: matt('#ffffff', 0.3),
    gelb: matt('#ffc21a', 0.4), waffel: matt('#d99a4e'), vanille: matt('#fff0b8', 0.5), erdbeere: matt('#ff7f9f', 0.5), kirsche: matt('#c4001a', 0.2),
  };
}

function anbau(t, stoffe, s = 1) {
  let geo, stoff = stoffe[t.stoff];
  const [a, b, c] = t.gr ?? [];
  if (t.form === 'box') geo = new THREE.BoxGeometry(a, b, c);
  if (t.form === 'kugel') geo = new THREE.SphereGeometry(1, 24, 16).scale(a, b, c);
  if (t.form === 'rohr') geo = new THREE.CylinderGeometry(a, a, b, 14).rotateX(Math.PI / 2);   // liegt in Fahrtrichtung
  if (t.form === 'kegel') geo = new THREE.ConeGeometry(a, b, 24);
  if (t.form === 'markise') {
    geo = new THREE.BoxGeometry(b, 0.03, a).translate(0, 0, a / 2).rotateX(0.45).rotateY(Math.PI / 2);
    stoff = new THREE.MeshStandardMaterial({ map: markisenBild(), roughness: 0.8 });
  }
  if (t.form === 'ring') geo = new THREE.TorusGeometry(a, b, 10, 36).scale(1, c ?? 1, 1);
  if (t.form === 'platte') { // Umriss aus [z, y], quer zur Fahrtrichtung a dick
    geo = new THREE.ExtrudeGeometry(new THREE.Shape(t.umriss.map(([z, y]) => new THREE.Vector2(z, y))), { depth: a - 0.04, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
    geo.translate(0, 0, -(a - 0.04) / 2).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-1, 0, 0)));
  }
  if (t.form === 'scheibe') { // liegende Platte: Umriss aus [x, z], a dick
    geo = new THREE.ExtrudeGeometry(new THREE.Shape(t.umriss.map(([x, z]) => new THREE.Vector2(x, z))), { depth: a - 0.03, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
    geo.translate(0, 0, -(a - 0.03) / 2).applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, -1, 0)));
  }
  if (t.form === 'kuppel') geo = new THREE.SphereGeometry(1, 24, 14, 0, Math.PI, 0, Math.PI / 2).scale(a, b, c);   // Viertelkugel, nach hinten offen
  if (t.form === 'netz') { // gewölbte Fläche aus Reihen von Punkten [x, y, z]
    const n = t.raster[0].length, idx = []; for (let i = 0; i < t.raster.length - 1; i++) for (let j = 0; j < n - 1; j++) { const o = i * n + j; idx.push(o, o + 1, o + n, o + 1, o + n + 1, o + n); }
    geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(t.raster.flat(2), 3)); geo.setIndex(idx); geo.computeVertexNormals();
    stoff = stoff.clone(); stoff.side = THREE.DoubleSide;
  }
  if (t.form === 'schlauch') {
    geo = schlauch(t.punkte, t.rund, s);
    if (t.bild) {
      const c = document.createElement('canvas'); c.width = c.height = 1024;
      ZEICHNER[t.bild](c.getContext('2d'), null, 1024, 1024);
      const bild = new THREE.CanvasTexture(c); bild.colorSpace = THREE.SRGBColorSpace; bild.anisotropy = 8;
      stoff = stoff.clone(); stoff.color.set('#ffffff'); stoff.map = bild;
    }
  }
  const m = new THREE.Mesh(geo, stoff), dreh = t.dreh ?? [0, 0, 0];
  m.position.set(...(t.pos ?? [0, 0, 0])); m.position.x *= s;
  m.rotation.set(dreh[0], dreh[1] * s, dreh[2] * s);
  return m;
}

/** Liefert { gruppe, aufbau, raeder: [{ lenk, dreh, r, vorn }], hoch, ruecklicht }. Ursprung: Bodenmitte. */
export function baueAuto(plan) {
  const stoffe = stoffeFuer(plan), gruppe = new THREE.Group(), aufbau = new THREE.Group(), raeder = [];
  if (plan.profil) aufbau.add(karosserie(plan, stoffe));
  if (plan.kabine) aufbau.add(kabine(plan, stoffe));
  for (const a of plan.aufdrucke ?? []) aufbau.add(...aufdruck(plan, a));
  for (const t of plan.teile) {
    aufbau.add(anbau(t, stoffe));
    if (t.spiegel) {
      const m = anbau(t, stoffe, -1);
      if (t.form === 'markise') m.rotation.y = Math.PI;
      aufbau.add(m);
    }
  }
  if (plan.nummer) {
    const { text, z, y, r } = plan.nummer, stoff = new THREE.MeshStandardMaterial({ map: nummernschild(text), transparent: true, roughness: 0.4, polygonOffset: true, polygonOffsetFactor: -2 });
    for (const s of [-1, 1]) {
      const m = new THREE.Mesh(new THREE.CircleGeometry(r, 32), stoff);
      m.position.set(s * (kurve(plan.breite, z) + 0.012), y, z); m.rotation.y = s * Math.PI / 2; aufbau.add(m);
    }
  }
  const { vorn, hinten } = plan.raeder;
  for (const z of [vorn, hinten]) for (const s of [-1, 1]) {
    const lenk = new THREE.Group(), dreh = rad(plan, stoffe, z === vorn), r = radR(plan, z === vorn);
    lenk.position.set(s * plan.werte.spur, r, z); lenk.add(dreh); gruppe.add(lenk);
    raeder.push({ lenk, dreh, r, vorn: z === vorn });
  }
  gruppe.add(aufbau);
  gruppe.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  const hoch = new THREE.Box3().setFromObject(gruppe).max.y;
  return { gruppe, aufbau, raeder, hoch, ruecklicht: stoffe.ruecklicht };
}

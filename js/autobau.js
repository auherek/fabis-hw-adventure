// Baut aus einem Bauplan (autos.js) ein 3D-Auto. Karosserie und Kabine entstehen aus
// Querschnitten, die entlang der Längsachse aufgereiht und verbunden werden.
import * as THREE from '../lib/three.module.js';
import { klemm, misch } from './gelaende.js';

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

function karosserie(plan, stoffe) {
  const g = new THREE.Group(), { profil, breite, unten, raeder } = plan;
  const z0 = profil[0][0], z1 = profil.at(-1)[0], R = raeder.r + 0.05, S = plan.streifen;
  const bogen = [];
  for (const m of [raeder.vorn, raeder.hinten]) for (let i = 0; i <= 16; i++) bogen.push(m - R * Math.cos(Math.PI * i / 16));
  const ecke = 0.14;
  const schnitt = z => {
    // zu den Enden hin wird der Querschnitt kleiner: runde Kanten wie aus dem Druckguss
    const d = klemm(1 - Math.min(z - z0, z1 - z) / ecke, 0, 1), k = 1 - Math.sqrt(1 - d * d * 0.98);
    const w = kurve(breite, z, 0.15) - 0.11 * k, oben = kurve(profil, z) - 0.09 * k;
    const basis = unten + 0.07 * k;
    let yb = basis;
    for (const m of [raeder.vorn, raeder.hinten]) {
      const t = R * R - (z - m) ** 2;
      if (t > 0) yb = Math.max(yb, raeder.r + Math.sqrt(t));
    }
    yb = Math.min(yb, oben - 0.07);
    const p = [];
    for (const [t] of FORM) {
      const y = misch(yb, oben, t), rel = (y - basis) / (oben - basis);
      p.push([w * kurve(FORM, rel, 0), y]);
    }
    const kron = x => oben + 0.025 * (1 - (x / (w * 0.89)) ** 2);
    for (const x of [w * 0.8, w * 0.55, S ? S.aussen : w * 0.3, S?.innen || w * 0.05, 0]) p.push([x, kron(x)]);
    return p;
  };
  const erste = FORM.length - 1;
  const zs = stellen(z0, z1, [...bogen, z0 + 0.01, z0 + 0.03, z1 - 0.01, z1 - 0.03]);
  const geo = huelle(zs, schnitt, h => S && (h === erste + 3 || (h > erste + 3 && !S.innen)) ? 1 : 0, 2);
  g.add(new THREE.Mesh(geo, [stoffe.lack, stoffe.streifen]));
  g.add(new THREE.Mesh(deckel(schnitt(z0), z0, false), stoffe.lack), new THREE.Mesh(deckel(schnitt(z1), z1, true), stoffe.lack));
  // dunkler Unterboden, zugleich Innenseite der Radkästen
  const innen = Math.min(plan.werte.spur - raeder.b / 2 - 0.03, 0.8), b0 = raeder.hinten - R - 0.05, b1 = raeder.vorn + R + 0.05;
  const h = Math.min(...stellen(b0, b1, []).map(z => kurve(profil, z))) - 0.08;
  const boden = new THREE.Mesh(new THREE.BoxGeometry(innen * 2, h - unten - 0.02, b1 - b0), stoffe.schwarz);
  boden.position.set(0, (h + unten + 0.02) / 2, (b0 + b1) / 2);
  g.add(boden);
  return g;
}

function kabine(plan, stoffe) {
  const { kontur, unten, oben, fenster } = plan.kabine, S = plan.streifen;
  const z0 = kontur[0][0], z1 = kontur.at(-1)[0], dach = Math.max(...kontur.map(p => p[1]));
  const kanten = [...kontur.map(p => p[0]), ...fenster.flat()];
  const schnitt = z => {
    const basis = Math.min(kurve(plan.profil, z), dach) - 0.04, y1 = Math.max(kurve(kontur, z, 0.05), basis + 0.002), H = y1 - basis;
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
    if (h >= 6 && steil && hoch > 0.05 && hoch < dach - a[0][1] - 0.015) return 1;
    if (S && (h === 8 || (h > 8 && !S.innen)) && h < M) return 2;
    return 0;
  };
  const g = new THREE.Group(), zs = stellen(z0, z1, kanten, 0.05);
  g.add(new THREE.Mesh(huelle(zs, schnitt, stoff, 3), [stoffe.dach, stoffe.glas, stoffe.streifen]));
  return g;
}

function rad(plan, stoffe) {
  const { r, b, art } = plan.raeder, g = new THREE.Group(), h = b / 2;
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
  g.add(drehen(new THREE.Mesh(new THREE.CylinderGeometry(rf, rf, b * 0.7, 28), stoffe.schwarz)));
  for (const s of [-1, 1]) {
    const x = s * h * 0.74;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rf * 0.95, rf * 0.09, 8, 28), stoffe.felge);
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
  const lack = f => new THREE.MeshPhysicalMaterial({ color: f, roughness: 0.4, metalness: 0, clearcoat: 0.7, clearcoatRoughness: 0.06 });
  const matt = (f, roughness = 0.7) => new THREE.MeshStandardMaterial({ color: f, roughness });
  const l = lack(plan.lack);
  return {
    lack: l, dach: plan.dach ? lack(plan.dach) : l, streifen: lack(plan.streifen?.farbe ?? plan.lack),
    glas: new THREE.MeshStandardMaterial({ color: '#16242e', roughness: 0.06, metalness: 0.5 }),
    gummi: matt('#1b1b1d', 0.9), schwarz: matt('#17181b', 0.6),
    felge: new THREE.MeshStandardMaterial({ color: plan.raeder.farbe, roughness: 0.25, metalness: 0.6 }),
    chrom: new THREE.MeshStandardMaterial({ color: '#e4e8ec', roughness: 0.15, metalness: 1 }),
    licht: new THREE.MeshStandardMaterial({ color: '#fffbe6', emissive: '#fff2c0', emissiveIntensity: 0.6, roughness: 0.2 }),
    ruecklicht: new THREE.MeshStandardMaterial({ color: '#b00010', emissive: '#ff1020', emissiveIntensity: 0.35, roughness: 0.3 }),
    gelb: matt('#ffc21a', 0.4), waffel: matt('#d99a4e'), vanille: matt('#fff0b8', 0.5), erdbeere: matt('#ff7f9f', 0.5), kirsche: matt('#c4001a', 0.2),
  };
}

function anbau(t, stoffe) {
  let geo, stoff = stoffe[t.stoff];
  const [a, b, c] = t.gr;
  if (t.form === 'box') geo = new THREE.BoxGeometry(a, b, c);
  if (t.form === 'kugel') geo = new THREE.SphereGeometry(1, 24, 16).scale(a, b, c);
  if (t.form === 'rohr') geo = new THREE.CylinderGeometry(a, a, b, 14).rotateX(Math.PI / 2);   // liegt in Fahrtrichtung
  if (t.form === 'kegel') geo = new THREE.ConeGeometry(a, b, 24);
  if (t.form === 'markise') {
    geo = new THREE.BoxGeometry(b, 0.03, a).translate(0, 0, a / 2).rotateX(0.45).rotateY(Math.PI / 2);
    stoff = new THREE.MeshStandardMaterial({ map: markisenBild(), roughness: 0.8 });
  }
  const m = new THREE.Mesh(geo, stoff);
  m.position.set(...t.pos);
  if (t.dreh) m.rotation.set(...t.dreh);
  return m;
}

/** Liefert { gruppe, aufbau, raeder: [{ lenk, dreh, vorn }], ruecklicht, r }. Ursprung: Bodenmitte. */
export function baueAuto(plan) {
  const stoffe = stoffeFuer(plan), gruppe = new THREE.Group(), aufbau = new THREE.Group(), raeder = [];
  aufbau.add(karosserie(plan, stoffe), kabine(plan, stoffe));
  for (const t of plan.teile) {
    aufbau.add(anbau(t, stoffe));
    if (t.spiegel) {
      const m = anbau(t, stoffe);
      m.position.x *= -1;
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
  const { vorn, hinten, r } = plan.raeder;
  for (const z of [vorn, hinten]) for (const s of [-1, 1]) {
    const lenk = new THREE.Group(), dreh = rad(plan, stoffe);
    lenk.position.set(s * plan.werte.spur, r, z); lenk.add(dreh); gruppe.add(lenk);
    raeder.push({ lenk, dreh, vorn: z === vorn });
  }
  gruppe.add(aufbau);
  gruppe.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; });
  return { gruppe, aufbau, raeder, r, ruecklicht: stoffe.ruecklicht };
}

// Gelände und Straßenverlauf: reine Rechnung ohne Browser und ohne three.js (testbar in Node).
// Einheiten: Meter. y zeigt nach oben. Fahrtrichtung bei Gierwinkel w: (sin w, cos w) in (x, z).

export const GROESSE = 1200;         // Kantenlänge der Welt
export const ZELLE = 2.5;            // Rasterweite des Höhenfelds
const N = GROESSE / ZELLE;           // Zellen je Kante
const HALB = GROESSE / 2;
export const RAND = 560;             // weiter hinaus geht es nicht

export const klemm = (v, a, b) => Math.min(b, Math.max(a, v));
export const misch = (a, b, t) => a + (b - a) * t;
export const weich = (a, b, v) => { const t = klemm((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

/** Wiederholbarer Zufall, damit die Welt bei jedem Start gleich aussieht. */
export function zufall(saat) {
  let s = saat >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function gitterwert(ix, iz) {
  let h = Math.imul(ix, 374761393) + Math.imul(iz, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296 * 2 - 1;
}
/** Glattes Rauschen von -1 bis 1. */
export function rauschen(x, z) {
  const ix = Math.floor(x), iz = Math.floor(z), fx = x - ix, fz = z - iz;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10), v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  return misch(
    misch(gitterwert(ix, iz), gitterwert(ix + 1, iz), u),
    misch(gitterwert(ix, iz + 1), gitterwert(ix + 1, iz + 1), u), v);
}

// ---------- Straßen ----------
// Kreuzungen brauchen keine Sonderbehandlung: Die Straßenhöhe hängt nur vom Ort ab (grund()).
const PLAN = [
  { name: 'Ringstraße', art: 'asphalt', breite: 11, zu: true, punkte: [
    [-280, -120], [-180, -260], [0, -290], [170, -240], [290, -110], [270, 60],
    [170, 150], [210, 280], [60, 330], [-120, 270], [-200, 150], [-310, 60]] },
  { name: 'Dorfstraße', art: 'asphalt', breite: 9, zu: false, punkte: [
    [-280, -120], [-150, -45], [0, 0], [130, -10], [270, 60]] },
  { name: 'Feldweg', art: 'erde', breite: 7, zu: false, punkte: [
    [0, 0], [-15, 100], [-75, 175], [-120, 270]] },
  { name: 'Rennbahn', art: 'bahn', breite: 13, zu: false, punkte: [
    [130, -10], [137, 60], [125, 130], [113, 200], [101, 270], [60, 330]] },
  { name: 'Seestraße', art: 'asphalt', breite: 9, zu: false, punkte: [
    [0, 0], [12, -70], [6, -150], [-12, -220], [0, -290]] },
  { name: 'Ostufer', art: 'asphalt', breite: 9, zu: false, punkte: [
    [170, -240], [190, -165], [172, -80], [130, -10]] },
  { name: 'Bergstraße', art: 'asphalt', breite: 9, zu: false, punkte: [
    [-150, -45], [-100, -105], [-145, -165], [-115, -220], [-180, -260]] },
  { name: 'Waldweg', art: 'erde', breite: 7, zu: false, punkte: [
    [-150, -45], [-165, 35], [-120, 105], [-75, 175]] },
  // Außen herum und die Verbindungen dorthin
  { name: 'Panoramastraße', art: 'asphalt', breite: 11, zu: true, punkte: [
    [-478, -50], [-420, -240], [-270, -385], [-60, -462], [160, -440], [350, -320], [462, -120],
    [455, 110], [345, 310], [140, 445], [-90, 470], [-310, 365], [-455, 160]] },
  { name: 'Kristallstollen', art: 'erde', breite: 9, zu: false, punkte: [
    [350, -320], [392, -230], [372, -120], [365, -10], [398, 80], [440, 160]] },
  { name: 'Stollenweg', art: 'asphalt', breite: 9, zu: false, punkte: [
    [-243, 122], [-300, 165], [-360, 180], [-415, 205], [-441, 195]] },
  { name: 'Klippenweg', art: 'erde', breite: 7, zu: false, punkte: [
    [60, 330], [35, 385], [55, 430], [25, 462]] },
  { name: 'Passstraße', art: 'asphalt', breite: 9, zu: false, punkte: [
    [-280, -120], [-330, -165], [-350, -230], [-420, -240]] },
  { name: 'Südstraße', art: 'asphalt', breite: 9, zu: false, punkte: [
    [170, -240], [205, -300], [180, -370], [160, -440]] },
];

function catmull(p0, p1, p2, p3, t) {
  const f = (a, b, c, d) => 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);
  return [f(p0[0], p1[0], p2[0], p3[0]), f(p0[1], p1[1], p2[1], p3[1])];
}

/** Straße als gleichmäßige Folge von Punkten mit Abstand von rund 2 m. */
function abtasten({ punkte, zu, ...rest }) {
  const n = punkte.length, fein = [];
  const p = i => zu ? punkte[(i + n) % n] : punkte[klemm(i, 0, n - 1)];
  for (let i = 0; i < (zu ? n : n - 1); i++)
    for (let k = 0; k < 80; k++) fein.push(catmull(p(i - 1), p(i), p(i + 1), p(i + 2), k / 80));
  fein.push(zu ? fein[0] : punkte[n - 1]);
  const weg = [0];
  for (let i = 1; i < fein.length; i++) weg.push(weg[i - 1] + Math.hypot(fein[i][0] - fein[i - 1][0], fein[i][1] - fein[i - 1][1]));
  const laenge = weg.at(-1), anzahl = Math.round(laenge / 2), stellen = [];
  for (let i = 0, j = 0; i <= anzahl; i++) {
    const s = laenge * i / anzahl;
    while (j < fein.length - 2 && weg[j + 1] < s) j++;
    const t = (s - weg[j]) / (weg[j + 1] - weg[j] || 1);
    stellen.push({ x: misch(fein[j][0], fein[j + 1][0], t), z: misch(fein[j][1], fein[j + 1][1], t), s });
  }
  stellen.forEach((q, i) => {
    const m = stellen.length - 1;
    const a = zu ? stellen[(i - 1 + m) % m] : stellen[Math.max(0, i - 1)];
    const b = zu ? stellen[(i + 1) % m] : stellen[Math.min(m, i + 1)];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    q.dx = (b.x - a.x) / l; q.dz = (b.z - a.z) / l;
  });
  return { ...rest, zu, laenge, stellen };
}
export const STRASSEN = PLAN.map(abtasten);
/** Geschlossener Kurvenzug, z. B. für die Ringe in der Luft. */
export const kurvenzug = punkte => abtasten({ punkte, zu: true });

export const SEE = { x: 95, z: -145, r: 58 };

// ---------- Looping ----------
// Steht auf der Rennbahn. Einfahrt auf der einen Spur, Ausfahrt auf der anderen, aus beiden Richtungen befahrbar.
// q zählt quer zur Fahrtrichtung w, positiv = links.
const bahnStelle = STRASSEN[3].stellen.reduce((a, q) => Math.abs(q.z - 165) < Math.abs(a.z - 165) ? q : a);
export const LOOPING = { x: bahnStelle.x, z: bahnStelle.z, w: Math.atan2(bahnStelle.dx, bahnStelle.dz), r: 8, breite: 4.6, versatz: 6 };
/** Querlage der Fahrspur im Looping; runde = zurückgelegter Winkel, richtung = 1 oder -1. */
export const loopingSpur = (runde, richtung) => richtung * LOOPING.versatz * (runde / (2 * Math.PI) - 0.5);

/** Punkt der Bahn [vor, hoch] beim Winkel a, davor und danach eben; innen = Abstand zur Bahn nach innen. */
const loopingPunkt = (a, innen) => {
  const { r } = LOOPING, k = klemm(a, 0, 2 * Math.PI), eben = (a - k) * r;
  return [(r - innen) * Math.sin(k) + eben, r - (r - innen) * Math.cos(k)];
};
/**
 * Lage eines Autos im Looping: Beide Achsen stehen auf der Bahn, das Auto dazwischen ist gerade.
 * vorn, hinten = Achsen längs vom Bezugspunkt aus. Liefert { vor, hoch, nick }.
 */
export function loopingLage(runde, vorn, hinten) {
  const { r } = LOOPING, a = loopingPunkt(runde + vorn / r, 0.1), b = loopingPunkt(runde + hinten / r, 0.1), t = -hinten / (vorn - hinten);
  return { vor: misch(b[0], a[0], t), hoch: misch(b[1], a[1], t), nick: Math.atan2(a[1] - b[1], a[0] - b[0]) };
}

/** Sanfte Grundform der Landschaft, auf der auch die Straßen liegen. Rund um den Looping ist sie eben. */
const LAND = { grund: 1, huegel: 1, berge: 1, wellen: 0, krater: 0, eis: false, meer: false };
let relief = LAND;
export const MEER = { y: -12, ab: 540 };       // Wasserspiegel rund um eine Insel; das Ufer liegt knapp hinter RAND
const huegelland = (x, z) => relief.grund * (11 * rauschen(x / 195 + 7.3, z / 195 + 2.1) + 2 * rauschen(x / 85 + 31, z / 85 + 11))
  + (relief.wellen ? relief.wellen * Math.sin(x / 17) * Math.sin(z / 17 + 1) : 0);
const grund = (x, z) => misch(LOOPING.y, huegelland(x, z), weich(22, 95, Math.hypot(x - LOOPING.x, z - LOOPING.z)));

// Rampen: (x, z) ist die Mitte der Anfahrkante, w die Fahrtrichtung.
/** Rampe auf einer Fahrspur; q = Lage quer, positiv = links. */
const aufSpur = (strasse, i, q, masse) => { const p = STRASSEN[strasse].stellen[i]; return { x: p.x + p.dz * q, z: p.z - p.dx * q, w: Math.atan2(p.dx, p.dz), ...masse }; };
export const RAMPEN = [
  { x: -45, z: 146, w: -0.69, breite: 6, auf: 13, ab: 4, hoch: 2.4 },
  { x: 215, z: -45, w: 0.5, breite: 8, auf: 15, ab: 5, hoch: 3.4 },
  { x: -235, z: 0, w: 2.4, breite: 8, auf: 14, ab: 5, hoch: 3.0 },
  aufSpur(4, 52, -2, { breite: 4.4, auf: 12, ab: 4, hoch: 2.4 }),
  aufSpur(3, 32, -3, { breite: 5.4, auf: 13, ab: 4, hoch: 2.8 }),
  aufSpur(8, 330, -2.7, { breite: 5, auf: 14, ab: 4, hoch: 3 }),
  aufSpur(8, 1010, -2.7, { breite: 5, auf: 14, ab: 4, hoch: 3 }),
  aufSpur(8, 1270, -2.7, { breite: 5, auf: 16, ab: 5, hoch: 3.6 }),
];

/** Geheime Plätze abseits der Straßen, siehe kette.js; w = Richtung der Maschine und des Katapults. Rundherum ist es eben. */
export const GEHEIM = [{ x: -190, z: 335, w: 1.99, finale: 'katapult' }, { x: 80, z: -370, w: 0.4, finale: 'regenbogen' }, { x: 212, z: 340, w: -2, finale: 'mini' }];

// ---------- Höhenfeld ----------
const hoehen = new Float32Array((N + 1) * (N + 1));
const strassenAbstand = new Float32Array((N + 1) * (N + 1)).fill(999); // Abstand zum Fahrbahnrand
const weltX = i => i * ZELLE - HALB;

for (const str of STRASSEN) for (const q of str.stellen) {
  const R = 60, i0 = Math.max(0, Math.ceil((q.x - R + HALB) / ZELLE)), i1 = Math.min(N, Math.floor((q.x + R + HALB) / ZELLE));
  const k0 = Math.max(0, Math.ceil((q.z - R + HALB) / ZELLE)), k1 = Math.min(N, Math.floor((q.z + R + HALB) / ZELLE));
  for (let k = k0; k <= k1; k++) for (let i = i0; i <= i1; i++) {
    const d = Math.hypot(weltX(i) - q.x, weltX(k) - q.z) - str.breite / 2, j = k * (N + 1) + i;
    if (d < strassenAbstand[j]) strassenAbstand[j] = d;
  }
}

/** Formt die Landschaft einer Welt (relief aus themen.js) in dasselbe Höhenfeld. Straßen, Rampen und Looping bleiben am Ort. */
export function praege(neu = {}) {
  relief = { ...LAND, ...neu };
  LOOPING.y = 0; LOOPING.y = huegelland(LOOPING.x, LOOPING.z);
  SEE.y = grund(SEE.x, SEE.z) - 2;
  const r0 = zufall(61), krater = Array.from({ length: relief.krater * 1.8 }, () => ({ x: (r0() - 0.5) * 1040, z: (r0() - 0.5) * 1040, r: 8 + r0() * 20 }));
  for (let k = 0; k <= N; k++) for (let i = 0; i <= N; i++) {
    const x = weltX(i), z = weltX(k), j = k * (N + 1) + i, r = Math.hypot(x, z);
    let huegel = relief.huegel * (9 * rauschen(x / 62 + 3, z / 62 + 9) + 2.2 * rauschen(x / 23, z / 23) + 5);
    for (const l of krater) {
      const d = Math.hypot(x - l.x, z - l.z) / l.r;
      if (d < 1.5) huegel += l.r * 0.22 * (d < 1 ? d * d * 1.25 - 1 : 0.25 * (1 - weich(1, 1.5, d)));
    }
    huegel *= weich(5, 45, strassenAbstand[j]) * weich(55, 110, r);
    for (const p of RAMPEN) huegel *= weich(18, 45, Math.hypot(x - p.x - 8 * Math.sin(p.w), z - p.z - 8 * Math.cos(p.w)));
    for (const p of GEHEIM) huegel *= weich(20, 45, Math.hypot(x - p.x, z - p.z));
    let h = grund(x, z) + huegel;
    // Berge als natürliche Grenze der Welt
    h += relief.berge * weich(507, 605, r) * (75 + 35 * rauschen(x / 55, z / 55));
    if (relief.meer) h = misch(h, MEER.y - 8, weich(545, 585, r));
    // See mit flachem Ufer
    const d = Math.hypot(x - SEE.x, z - SEE.z) + 9 * rauschen(x / 26 + 5, z / 26);
    if (d < SEE.r + 45) {
      const ufer = SEE.y + misch(-7, 1.4, weich(SEE.r * 0.35, SEE.r + 6, d));
      h = misch(ufer, h, weich(SEE.r + 4, SEE.r + 45, d));
      if (relief.eis && d < SEE.r) h = Math.max(h, SEE.y);
    }
    hoehen[j] = h;
  }
}
praege();

export const RASTER = { N, hoehen, strassenAbstand, weltX };

function feld(a, x, z) {
  const fx = klemm((x + HALB) / ZELLE, 0, N - 1e-6), fz = klemm((z + HALB) / ZELLE, 0, N - 1e-6);
  const i = Math.floor(fx), k = Math.floor(fz), u = fx - i, v = fz - k, j = k * (N + 1) + i;
  const h00 = a[j], h10 = a[j + 1], h01 = a[j + N + 1], h11 = a[j + N + 2];
  // gleiche Diagonale wie im sichtbaren Netz, damit Räder genau aufliegen
  return u + v <= 1 ? h00 + (h10 - h00) * u + (h01 - h00) * v : h11 + (h01 - h11) * (1 - u) + (h10 - h11) * (1 - v);
}
export const bodenHoehe = (x, z) => feld(hoehen, x, z);
/** Abstand zum nächsten Fahrbahnrand, negativ = auf der Straße. */
export const abstandStrasse = (x, z) => feld(strassenAbstand, x, z);

/** Höhe der Rampe an einer Stelle über ihrer Grundfläche, 0 außerhalb. */
function rampenHoehe(p, x, z) {
  const dx = x - p.x, dz = z - p.z, s = Math.sin(p.w), c = Math.cos(p.w);
  const l = dx * s + dz * c, q = dx * c - dz * s;
  if (Math.abs(q) > p.breite / 2 || l < 0 || l > p.auf + p.ab) return 0;
  return l < p.auf ? p.hoch * l / p.auf : p.hoch * (1 - (l - p.auf) / p.ab);
}
export const aufRampe = (x, z) => RAMPEN.some(p => rampenHoehe(p, x, z) > 0);
/** Höhe, auf der ein Auto steht: Boden oder Rampe. */
export function hoehe(x, z) {
  let h = bodenHoehe(x, z);
  for (const p of RAMPEN) {
    const r = rampenHoehe(p, x, z);
    if (r > 0) h += r;
  }
  return h;
}

/** Nächste Straßenstelle, z. B. zum Zurücksetzen. */
export function naechsteStelle(x, z) {
  let best = null, bd = Infinity;
  for (const strasse of STRASSEN) for (const q of strasse.stellen) {
    const d = (q.x - x) ** 2 + (q.z - z) ** 2;
    if (d < bd) { bd = d; best = { ...q, strasse }; }
  }
  return best;
}

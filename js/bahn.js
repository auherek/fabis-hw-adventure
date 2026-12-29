// Die Achterbahn, auf der man mitfahren kann: Verlauf und Lage auf den Schienen. Ohne Browser testbar.
// Punkte sind [x, y, z]. Runde = geschlossene Bahn für den Zug, Weg = Auffahrt + Runde + Abfahrt für das Auto.
import { bodenHoehe, klemm, misch } from './gelaende.js';

const plus = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const mal = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const weite = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const norm = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); };
const kreuz = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const zwischen = (a, b, t) => a.map((v, i) => misch(v, b[i], t));

/** Glatte geschlossene Kurve durch alle Punkte (Catmull-Rom, zentripetal: keine Schlaufen bei engen Punkten). */
function rundkurve(p) {
  const n = p.length, aus = [];
  for (let i = 0; i < n; i++) {
    const q = [-1, 0, 1, 2].map(k => p[(i + k + n) % n]), t = [0];
    for (let k = 1; k < 4; k++) t.push(t[k - 1] + Math.sqrt(weite(q[k], q[k - 1])));
    const m = (a, b, ta, tb, u) => zwischen(a, b, (u - ta) / (tb - ta));
    for (let k = 0; k < 40; k++) {
      const u = misch(t[1], t[2], k / 40), a = m(q[0], q[1], t[0], t[1], u), b = m(q[1], q[2], t[1], t[2], u), c = m(q[2], q[3], t[2], t[3], u);
      aus.push(m(m(a, b, t[0], t[2], u), m(b, c, t[1], t[3], u), t[1], t[2], u));
    }
  }
  return [...aus, aus[0]];
}
/** Bogen von a nach b mit vorgegebenen Richtungen am Anfang und Ende. */
function bogen([a, ra], [b, rb], n = 60) {
  const l = weite(a, b) * 1.15;
  return Array.from({ length: n }, (_, i) => { const t = i / n, t2 = t * t, t3 = t2 * t; return a.map((v, k) => (2 * t3 - 3 * t2 + 1) * v + (t3 - 2 * t2 + t) * l * ra[k] + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * l * rb[k]); });
}
/** Gleichmäßige Punkte, rund 1 m auseinander. */
function teile(p) {
  const weg = [0]; for (let i = 1; i < p.length; i++) weg.push(weg[i - 1] + weite(p[i], p[i - 1]));
  const laenge = weg.at(-1), n = Math.round(laenge), orte = [];
  for (let i = 0, j = 0; i <= n; i++) { const s = laenge * i / n; while (j < p.length - 2 && weg[j + 1] < s) j++; orte.push(zwischen(p[j], p[j + 1], (s - weg[j]) / (weg[j + 1] - weg[j] || 1))); }
  return { orte, laenge, takt: laenge / n };
}
/** Oben ist dort, wohin die Bahn sich biegt, plus Schwerkraft: So steht alles auch im Überschlag richtig. */
function lagen(orte, zu) {
  const n = zu ? orte.length - 1 : orte.length;
  return orte.slice(0, n).map((p, i) => {
    const k = zu ? 6 : Math.min(6, i, n - 1 - i), a = k ? orte[(i - k + n) % n] : orte[Math.max(0, i - 1)], b = k ? orte[(i + k) % n] : orte[Math.min(n - 1, i + 1)];
    const vor = norm(plus(b, a, -1)); let oben = [0, 0.62, 0];
    if (k) oben = plus(oben, plus(plus(a, b), p, -2), 0.55);
    oben = norm(plus(oben, vor, -mal(oben, vor)));
    return { p, vor, oben, seite: kreuz(oben, vor) };
  });
}

/** Tor vor der Auffahrt: Mitte und Fahrtrichtung. */
export const TOR = { x: 60, z: -68, w: Math.PI / 2, breite: 7.5 };
export const SCHIENE = 0.14;             // Oberkante der Schienen über dem Verlauf
const LANGSAM = 12, SCHNELL = 38;

export class Bahn {
  /** Erst nach praege() anlegen, die Höhen hängen vom Gelände ab. */
  constructor() {
    const pkt = [], ueber = (x, z, hoch) => [x, Math.max(bodenHoehe(x, z), 0) + hoch, z], HOCH = [12, 24, 34, 20, 11, 0, 11, 20, 15, 19, 15, 11, 0, 11, 15, 12];
    HOCH.forEach((hoch, i) => {
      const a = i / 16 * 2 * Math.PI, x = -5 + Math.cos(a) * 95, z = 28 + Math.sin(a) * 68;
      if (hoch) { pkt.push(ueber(x, z, hoch)); return; }
      const dx = -Math.sin(a) * 0.81, dz = Math.cos(a) * 0.59, y = ueber(x, z, 10)[1], r = 9;      // Überschlag
      for (let k = 0; k <= 10; k++) { const b = k / 10 * 2 * Math.PI, l = r * Math.sin(b) + (k - 5) * 0.7, q = (k - 5) * 0.55; pkt.push([x + dx * l - dz * q, y + r * (1 - Math.cos(b)), z + dz * l + dx * q]); }
    });
    const runde = teile(rundkurve(pkt));
    this.runde = { ...runde, lagen: lagen(runde.orte, true) };
    const L = this.runde.lagen, nahe = p => L.reduce((a, l, i) => weite(l.p, p) < weite(L[a].p, p) ? i : a, 0);
    const rauf = nahe(pkt[0]), runter = nahe(pkt.at(-2)), boden = (x, z, h) => [x, bodenHoehe(x, z) + h, z], T = TOR;
    // Abfahrt im Bogen über die Häuser hinweg auf die Wiese am Feldweg
    const ab = [[L[runter].p, L[runter].vor], [boden(76, 22, 15), norm([-0.05, -0.2, 1])], [boden(46, 62, 3), norm([-1, -0.16, 0])], [boden(16, 62, 0), [-1, 0, 0]]];
    const auffahrt = bogen([boden(T.x, T.z, 0), [Math.sin(T.w), 0, Math.cos(T.w)]], [L[rauf].p, L[rauf].vor]).map(([x, y, z], i) => [x, y + 3 * Math.sin(Math.PI * i / 60) ** 2, z]), mitte = [];      // mit Buckel, damit unten der Verkehr durchpasst
    for (let i = rauf; i !== runter; i = (i + 1) % L.length) mitte.push(L[i].p);
    const abfahrt = [...ab.slice(1).flatMap((q, i) => bogen(ab[i], q)), ab.at(-1)[0]], ueberBoden = p => {        // weich über jede Bodenwelle
      const b = bodenHoehe(p[0], p[2]) + 0.05, h = Math.max(0, 1 - Math.abs(p[1] - b) / 1.2); return [p[0], Math.max(p[1], b) + h * h * 0.3, p[2]];
    }, rampe = auffahrt.map(ueberBoden), weg = teile([...rampe, ...mitte, ...abfahrt.map(ueberBoden)]);
    this.lagen = lagen(weg.orte, false); this.laenge = weg.laenge; this.takt = weg.takt;
    this.rauf = teile([...rampe, mitte[0]]).laenge; this.runter = this.rauf + mitte.length * this.runde.takt; this.start = rauf * this.runde.takt;
  }
  /** Lage beim Weg s, davor und dahinter geradeaus weiter. */
  lage(s) {
    const n = this.lagen.length - 1, u = klemm(s, 0, this.laenge) / this.takt, i = Math.min(n - 1, Math.floor(u)), a = this.lagen[i], b = this.lagen[i + 1], t = u - i;
    const vor = norm(zwischen(a.vor, b.vor, t)), oben = norm(zwischen(a.oben, b.oben, t));
    return { p: plus(zwischen(a.p, b.p, t), vor, s - klemm(s, 0, this.laenge)), vor, oben };
  }
  /** Auto auf den Schienen: beide Achsen liegen auf, dazwischen gerade. */
  auto(s, vorn, hinten) {
    const a = this.lage(s + vorn).p, b = this.lage(s + hinten).p, vor = norm(plus(a, b, -1)); let { oben } = this.lage(s);
    oben = norm(plus(oben, vor, -mal(oben, vor)));
    return { p: plus(zwischen(b, a, -hinten / (vorn - hinten)), oben, SCHIENE), vor, oben, seite: kreuz(oben, vor) };
  }
  /** Stelle auf der Runde, an der das Auto ist oder gleich einfädelt; null = schon auf der Abfahrt. */
  aufRunde(s) { return s > this.runter ? null : (this.start + Math.max(0, s - this.rauf)) % this.runde.laenge; }
  /** Neues Tempo: bergab schneller, bergauf langsamer, aber nie zu langsam für den Überschlag. */
  tempo(s, v, dt, gas, bremse, boost) {
    const { vor } = this.lage(s);
    return klemm(v + (-11 * vor[1] + gas * 3 - bremse * 9 + (boost ? 12 : 0) - 0.004 * v * v) * dt, Math.min(v + 8 * dt, LANGSAM), SCHNELL);
  }
  /** Quert das Auto gerade das Tor in Fahrtrichtung? */
  einfahrt(x0, z0, f) {
    const s = Math.sin(TOR.w), c = Math.cos(TOR.w), dx = f.x - TOR.x, dz = f.z - TOR.z;
    return (x0 - TOR.x) * s + (z0 - TOR.z) * c < 0 && dx * s + dz * c >= 0 && Math.abs(dx * c - dz * s) < TOR.breite / 2 - 0.6 && Math.cos(f.w - TOR.w) > 0.6;
  }
}

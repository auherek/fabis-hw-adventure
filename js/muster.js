// Oberflächen wie Ziegel, Putz, Holz oder Gras, komplett berechnet (ohne Browser, in Node testbar).
// Jedes Muster ist eine nahtlos wiederholbare Kachel. Je Punkt entstehen Helligkeit (1 = Farbe unverändert), Höhe und Rauheit;
// aus der Höhe wird das Relief. Auf die Körper kommt das Ganze in oberflaeche.js.
import { zufall } from './gelaende.js';

export const KACHEL = 512;
const N = KACHEL, M = N - 1, TAU = Math.PI * 2;
const weich = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const rest = x => x - Math.floor(x);

let feld, korn;
/** Grundrauschen, einmal berechnet: feld = weiche Flecken (etwa -1 bis 1), korn = unabhängige Punkte. */
function grundstoff() {
  if (feld) return;
  const r = zufall(2024); feld = new Float32Array(N * N); korn = Float32Array.from({ length: N * N }, () => r() * 2 - 1);
  for (let p = 4, staerke = 0.55; p <= 64; p *= 2, staerke *= 0.6) {
    const g = Float32Array.from({ length: p * p }, () => r() * 2 - 1), z = N / p;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const i = x / z | 0, k = y / z | 0, u = weich(0, 1, x / z - i), v = weich(0, 1, y / z - k), i1 = (i + 1) % p, k1 = (k + 1) % p;
      feld[y * N + x] += staerke * ((g[k * p + i] * (1 - u) + g[k * p + i1] * u) * (1 - v) + (g[k1 * p + i] * (1 - u) + g[k1 * p + i1] * u) * v);
    }
  }
}
/** Rauschen an der Stelle x, y (0 bis 1); a und b ganzzahlig strecken es, damit es nahtlos bleibt. */
const n = (x, y, a = 1, b = a) => feld[((y * N * b | 0) & M) * N + ((x * N * a | 0) & M)];
const k = (x, y) => korn[((y * N | 0) & M) * N + ((x * N | 0) & M)];
/** Fester Zufallswert (0 bis 1) je Feld i, j. */
const los = (i, j, s = 0) => korn[((i * 37 + j * 101 + s * 211 + 7) & M) * N + ((i * 73 + j * 19 + s * 57 + 3) & M)] * 0.5 + 0.5;
/** Unregelmäßige Zellen (g mal g): Abstand zur nächsten und zweitnächsten Mitte, Zufallswert der Zelle. */
function zellen(x, y, g, s) {
  const X = x * g, Y = y * g, i0 = Math.floor(X), j0 = Math.floor(Y); let a = 9, b = 9, w = 0;
  for (let j = j0 - 1; j <= j0 + 1; j++) for (let i = i0 - 1; i <= i0 + 1; i++) {
    const im = (i + g) % g, jm = (j + g) % g, d = Math.hypot(i + 0.15 + 0.7 * los(im, jm, s) - X, j + 0.15 + 0.7 * los(im, jm, s + 1) - Y);
    if (d < a) { b = a; a = d; w = los(im, jm, s + 2); } else if (d < b) b = d;
  }
  return [a, b, w];
}
/** Abstand zum Rand eines Feldes, 0 an der Fuge; u, v = Lage im Feld, bx, by = Größe des Feldes in Metern. */
const fuge = (u, v, bx, by) => Math.min(Math.min(u, 1 - u) * bx, Math.min(v, 1 - v) * by);

// Name → { gross: Kantenlänge der Kachel in Metern, relief: Stärke, f(x, y) → [Helligkeit, Höhe, Rauheit] }, y zeigt nach oben
export const MUSTER = {
  glatt: { gross: 1, relief: 0, f: () => [1, 0, 1] },
  putz: { gross: 3, relief: 1.6, f: (x, y) => [1 + 0.09 * n(x, y) + 0.06 * n(x, y, 1, 0.25 * 4) + 0.05 * k(x, y), 0.5 * n(x, y, 5) + 0.22 * k(x, y), 1] },
  ziegel: { gross: 2.4, relief: 3, f: (x, y) => {
    const zeile = Math.floor(y * 14), X = x * 6 + (zeile % 2) * 0.5, i = Math.floor(X) % 6, d = fuge(rest(X), rest(y * 14), 0.4, 0.171) + 0.006 * n(x, y, 6), s = weich(0.008, 0.022, d), t = los(i, zeile);
    return [s * (0.78 + 0.34 * t + 0.12 * n(x, y, 4) + 0.06 * k(x, y)) + (1 - s) * (1.42 + 0.1 * k(x, y)), s * (1 + 0.25 * n(x, y, 6)) + 0.08 * k(x, y), 1];
  } },
  stein: { gross: 3, relief: 3, f: (x, y) => {
    const zeile = Math.floor(y * 6), v = rest(y * 6), l = [0, 0.2 + 0.1 * los(zeile, 1), 0.46 + 0.1 * los(zeile, 2), 0.72 + 0.12 * los(zeile, 3), 1], X = rest(x + zeile * 0.37 + 0.004 * n(x, y, 3));
    let i = 0; while (i < 3 && X > l[i + 1]) i++;
    const b = l[i + 1] - l[i], d = fuge((X - l[i]) / b, v, b * 3, 0.5) + 0.02 * n(x, y, 4), s = weich(0.012, 0.045, d);
    return [s * (0.86 + 0.3 * los(i, zeile, 4) + 0.18 * n(x, y, 3) + 0.05 * k(x, y)) + (1 - s) * 0.55, s * (1 + 0.5 * n(x, y, 4)) + 0.08 * k(x, y), 1];
  } },
  holz: { gross: 2.4, relief: 3, f: (x, y) => { // waagerechte Bretter, unten jeweils mit Schattenkante
    const i = Math.floor(y * 10), v = rest(y * 10), stoss = Math.abs(rest(x + los(i, 5)) - 0.5) * 2.4, m = n(x, y, 1, 7) * 0.6 + n(x, y, 2, 16) * 0.4, s = weich(0, 0.12, v) * weich(0, 0.008, stoss);
    return [(0.55 + 0.45 * s) * (0.9 + 0.22 * los(i, stoss > 0 ? 6 : 7) + 0.24 * m), s * (1.25 - 0.45 * v) + 0.12 * m, 0.95];
  } },
  bretter: { gross: 2.4, relief: 3, f: (x, y) => { // senkrechte Bretter mit Ästen
    const i = Math.floor(x * 10), u = rest(x * 10), m = n(x, y, 7, 1) * 0.6 + n(x, y, 16, 2) * 0.4, s = weich(0, 0.07, Math.min(u, 1 - u));
    const ast = weich(0.03, 0.012, Math.hypot((u - 0.5) * 0.24, (rest(y + los(i, 9)) - 0.5) * 1.6));
    return [(0.45 + 0.55 * s) * (0.9 + 0.24 * los(i, 8) + 0.24 * m) * (1 - 0.4 * ast), s + 0.12 * m, 0.95];
  } },
  dachziegel: { gross: 2.4, relief: 4, f: (x, y) => { // Biberschwanz: unten rund, jede Reihe versetzt und über der nächsten
    const zieg = (j, X) => { const u = rest(X) - 0.5, unten = j + 0.36 * (1 - Math.sqrt(Math.max(0, 1 - 4 * u * u * 0.96))); return [u, unten, Math.floor(X)]; };
    const Y = y * 8; let j = Math.floor(Y), [u, unten, i] = zieg(j, x * 8 + (((j % 2) + 2) % 2) * 0.5);
    if (Y < unten) { j--; [u, unten, i] = zieg(j, x * 8 + (((j % 2) + 2) % 2) * 0.5); }
    const v = Y - unten, spalt = weich(0.0, 0.05, 0.5 - Math.abs(u)), t = los(((i % 8) + 8) % 8, ((j % 8) + 8) % 8, 3);
    return [(0.62 + 0.38 * spalt) * (0.6 + 0.4 * weich(1.35, 0.7, v)) * (0.88 + 0.34 * t + 0.12 * n(x, y, 3)), (1 - v * 0.6) * (0.6 + 0.4 * spalt) + 0.05 * n(x, y, 6), 0.85];
  } },
  stroh: { gross: 2.4, relief: 3, f: (x, y) => {
    const m = n(x, y, 12, 1) * 0.6 + n(x, y, 24, 2) * 0.5, lage = rest(y * 3 + 0.06 * n(x, y, 8, 1)), s = weich(0, 0.14, lage);
    return [(0.6 + 0.4 * s) * (1.02 + 0.42 * m), s * (1.2 - lage * 0.5) + 0.5 * m, 1];
  } },
  platten: { gross: 3, relief: 2, f: (x, y) => { // Beton- oder Blechtafeln mit Schrauben
    const u = rest(x * 2), v = rest(y * 2), i = Math.floor(x * 2), j = Math.floor(y * 2), s = weich(0.006, 0.018, fuge(u, v, 1.5, 1.5));
    const loch = weich(0.022, 0.014, Math.hypot((Math.min(u, 1 - u) - 0.08) * 1.5, (Math.min(v, 1 - v) - 0.08) * 1.5));
    return [(0.55 + 0.45 * s) * (0.95 + 0.1 * los(i, j, 6) + 0.07 * n(x, y, 2) + 0.07 * n(x, y, 8, 1) * v + 0.03 * k(x, y)) * (1 - 0.35 * loch), s - 0.5 * loch + 0.04 * k(x, y), 0.8];
  } },
  lehm: { gross: 3, relief: 2.2, f: (x, y) => {
    const [a, b] = zellen(rest(x + 0.03 * n(x, y, 2)), rest(y + 0.03 * n(x, y, 3)), 5, 11), riss = weich(0.035, 0, b - a) * weich(-0.1, 0.35, n(x, y, 1)), halm = weich(0.62, 0.8, n(x, y, 3, 13));
    return [(1 + 0.16 * n(x, y) + 0.1 * n(x, y, 4) + 0.05 * k(x, y) + 0.12 * halm) * (1 - 0.4 * riss), 0.9 * n(x, y, 2) + 0.12 * k(x, y) - riss + 0.2 * halm, 1];
  } },
  blech: { gross: 2.4, relief: 3, f: (x, y) => [1 + 0.16 * Math.cos(x * 12 * TAU) + 0.1 * n(x, y, 6, 1) + 0.06 * n(x, y, 2), 0.7 * Math.cos(x * 12 * TAU), 0.6] },
  schnee: { gross: 5, relief: 2, f: (x, y) => [1 + 0.05 * n(x, y) + 0.05 * Math.max(0, k(x, y)) ** 4, 1.6 * n(x, y) + 0.1 * k(x, y), 0.85] },
  rinde: { gross: 1.6, relief: 4, f: (x, y) => { const m = n(x, y, 5, 1) + 0.5 * n(x, y, 11, 2), s = weich(-0.35, 0.25, m); return [0.6 + 0.55 * s + 0.1 * k(x, y), s + 0.1 * n(x, y, 6), 1]; } },
  laub: { gross: 2.6, relief: 3, halme: { zahl: 3600, lang: [20, 34], breit: 6, hell: [0.7, 0.6] }, f: (x, y) => [0.55 + 0.1 * n(x, y, 2), 0, 0.95] },
  nadeln: { gross: 2.6, relief: 3, halme: { zahl: 7000, lang: [26, 46], breit: 2, hell: [0.62, 0.7], richtung: -Math.PI / 2 }, f: (x, y) => [0.5 + 0.1 * n(x, y, 2), 0, 0.95] },
  fels: { gross: 7, relief: 3.5, f: (x, y) => {
    const [a, b, w] = zellen(rest(x + 0.05 * n(x, y, 2)), rest(y + 0.05 * n(x, y, 3)), 6, 31), s = weich(0, 0.09, b - a), g = 1 - Math.abs(n(x, y, 1, 2));
    return [(0.68 + 0.32 * s) * (0.72 + 0.22 * w + 0.22 * g + 0.2 * n(x, y, 4)), s * (0.6 + w * 0.6) + 0.7 * n(x, y, 3) - 0.2 * a, 1];
  } },
  gras: { gross: 4, relief: 2.6, halme: { zahl: 15000, lang: [9, 21], breit: 0, hell: [0.72, 0.5] }, f: (x, y) => [0.9 + 0.16 * n(x, y) + 0.12 * n(x, y, 6), 0.3 * n(x, y, 4), 1] },
  sand: { gross: 5, relief: 2.2, f: (x, y) => { const w = Math.sin(TAU * (y * 14 + 1.1 * n(x, y, 1) + 0.25 * n(x, y, 3))), st = 0.55 + 0.45 * n(x, y, 2); return [1 + 0.07 * w * st + 0.07 * n(x, y) + 0.09 * k(x, y), 0.6 * w * st + 0.12 * k(x, y), 1]; } },
  asphalt: { gross: 2.5, relief: 2.4, f: (x, y) => { const [a, , w] = zellen(x, y, 64, 41), s = weich(0.5, 0.25, a); return [0.9 + 0.2 * s * (w - 0.3) + 0.1 * n(x, y) + 0.1 * k(x, y), 0.6 * s * w + 0.15 * k(x, y), 1]; } },
  kies: { gross: 3, relief: 3, f: (x, y) => { const [a, b, w] = zellen(x, y, 22, 51), s = weich(0, 0.22, b - a) * (w > 0.45 ? 1 : 0.25); return [0.86 + 0.34 * s * (w - 0.35) + 0.14 * n(x, y) + 0.08 * k(x, y), s * (1 - a) + 0.12 * k(x, y), 1]; } },
  stoff: { gross: 1.2, relief: 2, f: (x, y) => { const q = Math.sin(x * 40 * TAU), l = Math.sin(y * 40 * TAU), oben = (Math.floor(x * 40) + Math.floor(y * 40)) % 2; return [1 + 0.13 * (oben ? q : l) + 0.08 * n(x, y) + 0.06 * k(x, y), 0.4 * (oben ? q : l) + 0.2 * k(x, y), 1]; } },
  glas: { gross: 3, relief: 0.25, f: (x, y) => [1 + 0.14 * Math.sin(TAU * (x + y)) + 0.05 * n(x, y), n(x, y), 0.14] },
};
export const NAMEN = Object.keys(MUSTER);
export const NUMMER = Object.fromEntries(NAMEN.map((name, i) => [name, i]));

/** Eine Kachel als Bytes: Helligkeit / 2, Relief quer, Relief hoch, Rauheit. */
export function kachelBild(name, ziel = new Uint8Array(N * N * 4)) {
  grundstoff();
  const { f, relief, halme } = MUSTER[name], farbe = new Float32Array(N * N), hoehe = new Float32Array(N * N), rauh = new Float32Array(N * N);
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) [farbe[i], hoehe[i], rauh[i]] = f(x / N, y / N);
  if (halme) { // einzelne Halme, Nadeln oder Blätter übereinander, unten dunkel, oben hell
    const r = zufall(8), { zahl, lang, breit, hell, richtung } = halme;
    for (let h = 0; h < zahl; h++) {
      const x0 = r() * N, y0 = r() * N, a = richtung === undefined ? r() * TAU : richtung + (r() - 0.5) * 1.1, l = lang[0] + r() * (lang[1] - lang[0]), t = hell[0] + r() * hell[1], dx = Math.cos(a), dy = Math.sin(a);
      for (let s = 0; s < l; s++) {
        const q = s / l, B = breit * Math.sin(Math.PI * Math.min(1, q * 0.92 + 0.08));       // Blätter sind in der Mitte am breitesten
        for (let b = -B; b <= B; b += 0.8) { const i = ((y0 + dy * s + dx * b) & M) * N + ((x0 + dx * s - dy * b) & M); farbe[i] = farbe[i] * 0.3 + 0.7 * t * (0.72 + 0.5 * q) * (breit > 4 && Math.abs(b) < 0.8 ? 0.85 : 1); hoehe[i] = 0.3 + q * 0.7 * t; }
      }
    }
  }
  // Die mittlere Helligkeit bleibt 1, damit die Farben der Welten so bleiben, wie sie gedacht sind
  let summe = 0; for (const w of farbe) summe += w; const mittel = summe / farbe.length;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i++) {
    const dx = (hoehe[y * N + ((x + 1) & M)] - hoehe[y * N + ((x - 1) & M)]) * relief * 0.35, dy = (hoehe[((y + 1) & M) * N + x] - hoehe[((y - 1) & M) * N + x]) * relief * 0.35, l = Math.hypot(dx, dy, 1);
    const b = w => Math.max(0, Math.min(255, Math.round(w)));
    ziel[i * 4] = b(farbe[i] / mittel * (1 - 0.12 * dy / l) * 127.5); ziel[i * 4 + 1] = b(127.5 - 127.5 * dx / l); ziel[i * 4 + 2] = b(127.5 - 127.5 * dy / l); ziel[i * 4 + 3] = b(rauh[i] * 255);
  }
  return ziel;
}

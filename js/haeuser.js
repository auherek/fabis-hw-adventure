// Häuser, die Risse bekommen und einstürzen: Schaden, Risslinien und fallende Trümmer. Nur Rechnung, ohne Browser testbar.
import { bodenHoehe, zufall, klemm } from './gelaende.js';

/** haelt = Schaden bis zum Einsturz; ein Rumms ab `ab` m/s zählt 1, ab `stark` m/s 2; pause = Sekunden zwischen zwei Treffern. */
export const ABRISS = { haelt: 5, ab: 3.5, stark: 16, pause: 0.6, wiederNach: 60, abstand: 40 };
const G = 16;

// Bauplan eines Hauses: { x, y, z, w, b, t, h, first, wand, dach, name, rund }
// b breit (x), t tief (z), h Traufhöhe, first = Giebelhöhe; rund = Windmühle mit Kegelturm
export const turmRadius = y => 3.8 - (y + 2) * 0.1;
const LAGEN = { vorn: [0, 1], hinten: [0, -1], rechts: [1, 0], links: [-1, 0] };

/** Punkt auf der Wand: u waagerecht, y hoch, vor = Abstand vor der Wand. Liefert [x, y, z] in Hausrichtung. */
export function wandPunkt(p, seite, u, y, vor) {
  if (p.rund) { const a = seite + u / 3.2, r = turmRadius(y) + vor; return [Math.sin(a) * r, y, Math.cos(a) * r]; }
  const [nx, nz] = LAGEN[seite], d = (nx ? p.b : p.t) / 2 + vor;
  return [nx * d + nz * u, y, nz * d - nx * u];
}
const halbeBreite = (p, seite) => p.rund ? Infinity : (LAGEN[seite][0] ? p.t : p.b) / 2 - 0.1;

/** Oberkante der Wand bei u; vorn und hinten geht sie bis in den Giebel. */
const oberkante = (p, seite, u) => p.h + (p.rund || LAGEN[seite][0] ? 0 : p.first * Math.max(0, 1 - Math.abs(u) / (p.b / 2)));
/** Gezackte, verzweigte Risse ab (u, y). Liefert Strecken { u1, y1, d1, u2, y2, d2 }, d = halbe Breite des Spalts. */
export function risse(p, seite, u0, y0, schaden, r) {
  const strecken = [], breit = halbeBreite(p, seite);
  const zweig = (u, y, winkel, laenge, dicke) => {
    const ganz = laenge;
    while (laenge > 0) {
      winkel += (r() - 0.5) * 1.3;
      const l = 0.3 + r() * 0.35, u2 = u + Math.sin(winkel) * l, y2 = y + Math.cos(winkel) * l;
      if (Math.abs(u2) > breit || y2 < 0.15 || y2 > oberkante(p, seite, u2) - 0.25) return;
      const d1 = dicke * (0.25 + 0.75 * laenge / ganz); laenge -= l;
      const d2 = laenge > 0 ? dicke * (0.25 + 0.75 * laenge / ganz) : 0;
      strecken.push({ u1: u, y1: y, d1, u2, y2, d2 });
      if (r() < 0.28 && dicke > 0.05) zweig(u2, y2, winkel + (r() < 0.5 ? -1 : 1) * (0.6 + r() * 0.5), laenge * 0.6, dicke * 0.6);
      u = u2; y = y2;
    }
  };
  u0 = klemm(u0, -breit + 0.3, breit - 0.3); y0 = klemm(y0, 0.5, p.h - 0.5);
  const n = 4;
  for (let i = 0; i < n; i++) zweig(u0, y0, (i / (n - 1) - 0.5) * 3.2 + (r() - 0.5) * 0.7, 1.5 + schaden * 0.8 + r(), 0.06 + schaden * 0.008);
  return strecken;
}

/** Zerlegt ein Haus in Quader { x, y, z, b, h, t, w, kipp, farbe } in Hausrichtung. */
export function zerlege(p) {
  const teile = [], dazu = (x, y, z, b, h, t, farbe, w = 0, kipp = 0) => teile.push({ x, y, z, b, h, t, w, kipp, farbe });
  if (p.rund) {
    for (let y = 0.75; y < 12; y += 1.5) for (let i = 0; i < 10; i++) { const a = (i + (y % 3 > 1 ? 0.5 : 0)) * Math.PI / 5, r = turmRadius(y) - 0.2; dazu(Math.sin(a) * r, y, Math.cos(a) * r, r * 0.6, 1.45, 0.4, p.wand, a); }
    for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; dazu(Math.sin(a) * 1.4, 13.2, Math.cos(a) * 1.4, 1.5, 0.25, 2.2, p.dach, a); }
    if (p.rotor === 'riesenrad') for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; dazu(Math.sin(a) * 9, 10.6 + Math.cos(a) * 9, 4.3, 1.5, i % 2 ? 1.5 : 0.4, i % 2 ? 1.5 : 0.4, ['#ff4f6b', '#ffffff', '#38b6ff', '#ffffff', '#7ed957', '#ffffff', '#ffd23c'][i % 7]); }
    if (p.rotor === 'muehle') for (let i = 0; i < 4; i++) for (const l of [2.6, 6]) { const a = i * Math.PI / 2; dazu(Math.sin(a) * l, 10.6 + Math.cos(a) * l, 3.7, i % 2 ? 3 : 1.5, i % 2 ? 1.5 : 3, 0.12, i % 2 ? '#e2532f' : '#fffaf0'); }
    return teile;
  }
  const g = p.h > 8 ? 2.4 : 1.6;                      // Hochhäuser in größeren Brocken, sonst werden es zu viele
  const reihen = Math.round(p.h / (g - 0.1)), hoch = p.h / reihen;
  for (const seite in LAGEN) {
    const quer = LAGEN[seite][0] !== 0, breit = quer ? p.t : p.b, n = Math.round(breit / g), l = breit / n;
    const stein = (u, y, bb, farbe) => { const [x, , z] = wandPunkt(p, seite, u, y, -0.2); dazu(x, y, z, quer ? 0.4 : bb, hoch * 0.97, quer ? bb : 0.4, farbe); };
    for (let k = 0; k < reihen; k++) for (let i = 0; i < n; i++) stein((i + 0.5) * l - breit / 2, (k + 0.5) * hoch, l * 0.97, p.fenster && k % 2 && i % 3 === 1 ? p.fenster : p.wand);
    if (!quer) for (let y = hoch / 2; y < p.first; y += hoch) { const w = breit * (1 - y / p.first), m = Math.max(1, Math.round(w / 1.6)); for (let i = 0; i < m; i++) stein((i + 0.5) * w / m - w / 2, p.h + y, w / m * 0.97, p.wand); }
  }
  const lang = Math.hypot(p.b / 2, p.first) + 0.5, kipp = Math.atan2(p.first, p.b / 2), m = Math.round(lang / (g + 0.1)), n = Math.round((p.t + 1.2) / (g + 0.3));
  for (const s of [-1, 1]) for (let i = 0; i < m; i++) for (let k = 0; k < n; k++) {
    const l = (i + 0.5) * lang / m;
    dazu(s * l * Math.cos(kipp), p.h + p.first + 0.12 - l * Math.sin(kipp), ((k + 0.5) / n - 0.5) * (p.t + 1.2), lang / m * 0.97, 0.26, (p.t + 1.2) / n * 0.97, p.dach, 0, -s * kipp);
  }
  return teile;
}

/** Fallende Teile. Sie kommen zur Ruhe und fliegen weg, wenn ein Auto hindurchfährt. */
export class Truemmer {
  constructor(p, r) {
    const s = Math.sin(p.w), c = Math.cos(p.w), halb = Math.max(p.b, p.t) / 2;
    this.wach = true;
    this.teile = zerlege(p).map(q => {
      const x = p.x + q.x * c + q.z * s, z = p.z - q.x * s + q.z * c, weg = 0.6 + r() * 2.2, d = Math.hypot(x - p.x, z - p.z) || 1;
      return {
        ...q, x, y: p.y + q.y, z, w: p.w + q.w, nick: 0, warte: r() * 0.25 + q.y * 0.05, ruht: false,
        vx: (x - p.x) / d * weg + (r() - 0.5) * 1.5, vz: (z - p.z) / d * weg + (r() - 0.5) * 1.5, vy: 0,
        dw: (r() - 0.5) * 3, dk: (r() - 0.5) * 5, dn: (r() - 0.5) * 5,
        stapel: r() * 1.3 * Math.max(0, 1 - d / (halb * 1.3)),          // in der Mitte liegt der Haufen höher
      };
    });
  }
  schritt(dt, f) {
    const v = f.tempo, nah = v > 1.5;
    let wach = false;
    for (const q of this.teile) {
      if (nah && !q.warte) {
        const dx = q.x - f.x, dz = q.z - f.z, d = Math.hypot(dx, dz);
        if (d < 2.3 && Math.abs(q.y - f.y) < 2) {
          const k = Math.min(9, v * 0.45) / (d || 1);
          Object.assign(q, { vx: f.vx * 0.55 + dx * k, vz: f.vz * 0.55 + dz * k, vy: 2 + Math.min(5, v * 0.2), stapel: 0, ruht: false, dw: dx * 3, dk: dz * 4, dn: dx * 4 });
        }
      }
      if (q.ruht) continue;
      wach = true;
      if (q.warte) { q.warte = Math.max(0, q.warte - dt); continue; }
      q.vy -= G * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt;
      const unten = bodenHoehe(q.x, q.z) + q.h / 2 * Math.abs(Math.cos(q.kipp) * Math.cos(q.nick)) + Math.min(q.b, q.t) / 2 * Math.min(1, Math.abs(Math.sin(q.kipp)) + Math.abs(Math.sin(q.nick))) + q.stapel;
      if (q.y > unten) { q.w += q.dw * dt; q.kipp += q.dk * dt; q.nick += q.dn * dt; continue; }
      q.y = unten; q.vy = q.vy < -3 ? -q.vy * 0.25 : 0;
      // am Boden bremsen und auf die nächste flache Seite kippen
      const b = Math.exp(-dt * 6); q.vx *= b; q.vz *= b; q.dw *= b; q.w += q.dw * dt;
      const flach = a => Math.round(a / (Math.PI / 2)) * Math.PI / 2, zu = 1 - Math.exp(-dt * 9);
      q.kipp += (flach(q.kipp) - q.kipp) * zu; q.nick += (flach(q.nick) - q.nick) * zu; q.dk *= b; q.dn *= b;
      if (!q.vy && Math.hypot(q.vx, q.vz) < 0.05 && Math.abs(flach(q.kipp) - q.kipp) + Math.abs(flach(q.nick) - q.nick) < 0.02) q.ruht = true;
    }
    this.wach = wach;
  }
}

export class Haeuser {
  /** bauten: Baupläne, jeweils mit `hindernis` aus der Fahrphysik */
  constructor(bauten) {
    this.zufall = zufall(23);
    this.liste = bauten.map(plan => ({ plan, schaden: 0, pause: 0, risse: [], truemmer: null, seit: 0 }));
    this.zu = new Map(this.liste.map(h => [h.plan.hindernis, h]));
  }
  /** Stoß aus der Fahrphysik auswerten. Liefert null oder { art: 'riss' | 'einsturz', haus, noch }. */
  treffer(e) {
    const haus = this.zu.get(e.hindernis);
    if (!haus || haus.truemmer || (haus.pause && !e.riese) || e.wucht < ABRISS.ab) return null;
    const p = haus.plan, s = Math.sin(p.w), c = Math.cos(p.w), dx = e.x - p.x, dz = e.z - p.z, r = this.zufall;
    haus.pause = ABRISS.pause; haus.schaden += e.riese ? ABRISS.haelt : e.wucht >= ABRISS.stark ? 2 : 1;
    if (haus.schaden >= ABRISS.haelt) {
      haus.truemmer = new Truemmer(p, r); haus.seit = 0; p.hindernis.weg = true;
      return { art: 'einsturz', haus, noch: 0 };
    }
    const lx = dx * c - dz * s, lz = dx * s + dz * c, nx = e.nx * c - e.nz * s, nz = e.nx * s + e.nz * c;
    const seite = p.rund ? Math.atan2(lx, lz) : Math.abs(nx) > Math.abs(nz) ? (nx > 0 ? 'rechts' : 'links') : nz > 0 ? 'vorn' : 'hinten';
    const u = p.rund ? 0 : LAGEN[seite][1] * lx - LAGEN[seite][0] * lz;
    const dazu = (seite, u, y) => haus.risse.push({ seite, strecken: risse(p, seite, u, y, haus.schaden, r) });
    // Weitere Treffer an derselben Stelle reißen höher und seitlich davon, sonst wird es ein schwarzer Fleck
    const mehr = haus.risse.length ? haus.schaden : 0;
    dazu(seite, u + (r() - 0.5) * mehr * 1.6, e.y - p.y + 0.9 + mehr * 0.8);
    // Später reißt es auch an den anderen Wänden
    if (haus.schaden >= 3) for (const a of p.rund ? [seite + 2, seite - 2] : Object.keys(LAGEN).filter(a => a !== seite)) dazu(a, (r() - 0.5) * 5, 1.5 + r() * (p.h - 2));
    return { art: 'riss', haus, noch: ABRISS.haelt - haus.schaden };
  }
  /** Trümmer bewegen; ist das Auto weit genug weg, steht das Haus nach einer Weile wieder. Liefert neu gebaute Häuser. */
  schritt(dt, f) {
    const neu = [];
    for (const h of this.liste) {
      h.pause = Math.max(0, h.pause - dt);
      if (!h.truemmer) continue;
      const weit = Math.hypot(h.plan.x - f.x, h.plan.z - f.z);
      h.seit += dt;
      if (h.truemmer.wach || weit < ABRISS.abstand) h.truemmer.schritt(dt, f);
      if (h.seit > ABRISS.wiederNach && weit > ABRISS.abstand) {
        Object.assign(h, { schaden: 0, risse: [], truemmer: null }); h.plan.hindernis.weg = false; neu.push(h);
      }
    }
    return neu;
  }
}

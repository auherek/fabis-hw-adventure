// Die Himmelsrunde: Ringe, Gewitterwolken und Ballons für fliegende Autos. Ohne Browser testbar.
import { bodenHoehe, zufall, klemm, kurvenzug } from './gelaende.js';
import { FLUG } from './fahren.js';

// greift = Fangradius; gold = Sekunden Flugzeit, blau = Sekunden Boost. Jeder weitere Ring eines Flugs bringt
// nur noch den Anteil schwund des vorigen, damit niemand endlos fliegt.
export const RING = { r: 5.5, greift: 7, gold: 2.4, blau: 2, schwund: 0.87 };
export const WOLKE = { r: 6, kostet: 2.5 };
export const BALLON = { r: 5 };
const WIEDER = 15;

// Geschlossene Runde, die hinter allen drei Rampen in Flugrichtung vorbeiführt
const RUNDE = kurvenzug([[255, 45], [228, 135], [145, 215], [45, 228], [-40, 208], [-112, 190], [-185, 140], [-225, 60], [-205, -30], [-165, -95], [-100, -175], [0, -222], [110, -215], [205, -140], [240, -50]]);
const stelle = s => RUNDE.stellen[Math.round(((s % RUNDE.laenge) + RUNDE.laenge) % RUNDE.laenge / RUNDE.laenge * (RUNDE.stellen.length - 1))];
/** Flughöhe der Runde: über dem Schnitt der Umgebung, damit sie ruhig bleibt. */
function hoehe(s) {
  let h = 0;
  for (let k = -3; k <= 3; k++) { const q = stelle(s + k * 14); h += bodenHoehe(q.x, q.z) / 7; }
  return h + 20 + 3 * Math.sin(s / 75);
}
/** Waagerechter Abstand zur Himmelsrunde: Hohe Bauten halten Abstand. */
export const abstandRunde = (x, z) => RUNDE.stellen.reduce((a, q) => Math.min(a, Math.hypot(q.x - x, q.z - z)), Infinity);
const punkt = (s, seite = 0) => { const q = stelle(s); return { x: q.x + q.dz * seite, z: q.z - q.dx * seite, y: hoehe(s), w: Math.atan2(q.dx, q.dz), s }; };

export class Luftraum {
  constructor() {
    const r = zufall(7), n = Math.round(RUNDE.laenge / 48), abstand = RUNDE.laenge / n;
    this.ringe = Array.from({ length: n }, (_, i) => ({ ...punkt(i * abstand), art: i % 4 === 3 ? 'blau' : 'gold', weg: 0 }));
    // Wolken knapp neben der Ideallinie zwischen zwei Ringen, Ballons etwas weiter außen
    this.wolken = [2, 7, 12, 17, 22, 26].filter(i => i < n).map((i, k) => ({ ...punkt((i + 0.5) * abstand, (k % 2 ? 1 : -1) * (9 + r() * 3)), weg: 0 }));
    this.ballons = [4, 9, 15, 20, 24].filter(i => i < n).map((i, k) => ({ ...punkt((i + 0.5) * abstand, (k % 2 ? -1 : 1) * (15 + r() * 6)), nr: k, weg: 0 }));
  }
  /** Einmal je Bild; ändert Flugzeit und Tempo und liefert die Ereignisse. */
  schritt(dt, f) {
    for (const l of [this.ringe, this.wolken, this.ballons]) for (const d of l) if (d.weg) d.weg = Math.max(0, d.weg - dt);
    f.zielhoehe = null;
    if (!f.flug) return [];
    const ereignisse = [], u = f.flug, weit = d => Math.hypot(d.x - f.x, d.y - f.y, d.z - f.z);
    let nah = 55;
    for (const d of this.ringe) {
      if (d.weg) continue;
      const w = weit(d);
      if (w < RING.greift) {
        const mehr = (d.art === 'gold' ? RING.gold : 1) * RING.schwund ** u.ringe;
        d.weg = WIEDER; u.ringe++;
        // Wer schon gleitet, bekommt keine neue Kraft mehr: Der Flug geht zu Ende
        if (u.rest > 0) u.rest = Math.min(FLUG.laengstens, u.rest + mehr);
        if (d.art === 'blau') f.boost = Math.max(f.boost, RING.blau);
        ereignisse.push({ art: 'ring', farbe: d.art, nummer: u.ringe, ding: d });
      } else if (w < nah) {
        const vor = ((d.x - f.x) * Math.sin(f.w) + (d.z - f.z) * Math.cos(f.w)) / Math.hypot(d.x - f.x, d.z - f.z);
        if (vor > 0.75) { nah = w; f.zielhoehe = d.y; }
      }
    }
    for (const d of this.wolken) if (!d.weg && weit(d) < WOLKE.r + 1) {
      d.weg = 4; u.rest = u.rest && Math.max(0.01, u.rest - WOLKE.kostet); f.boost = 0; f.vx *= 0.6; f.vz *= 0.6;
      ereignisse.push({ art: 'gewitter', ding: d });
    }
    for (const d of this.ballons) {
      const w = weit(d), tief = BALLON.r + 1.5 - w;
      if (tief <= 0) continue;
      const nx = (f.x - d.x) / (w || 1), nz = (f.z - d.z) / (w || 1);
      f.x += nx * tief; f.z += nz * tief; f.y += Math.max(0, tief * 0.5);
      if (u.rest) f.vy = 13;                            // beim Ausgleiten nur noch abprallen
      if (!d.weg) { d.weg = 1.2; ereignisse.push({ art: 'ballon', ding: d }); }
    }
    return ereignisse;
  }
}

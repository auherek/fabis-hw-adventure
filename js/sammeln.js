// Dinge zum Einsammeln: wo sie liegen, wer sie bekommt, wann sie wiederkommen. Ohne Browser testbar.
import { STRASSEN, LOOPING, RAMPEN, SEE, hoehe, zufall } from './gelaende.js';
import { BOOST, FLUG } from './fahren.js';
import { MAGNET } from './talente.js';
import { Gewoelbe } from './gewoelbe.js';

export const SCHATZ = 10;               // Sterne in der Truhe
export const STERNE_FUER_BOOST = 10, FLUEGEL_PREIS = 10;
const WIEDER = { blitz: 20, stern: 45, fluegel: 30, schatz: 90 };   // Sekunden bis zum Nachwachsen

/** Feste Plätze: Reihen auf allen Straßen, über den Rampen und hinter dem Looping. */
function plaetze(imSee) {
  const r = zufall(99), liste = [];
  const dazu = (art, x, z, hoch = 1.1) => {
    // Abstand zum Looping, sonst liegen Dinge in der Bahn
    if (Math.hypot(x - LOOPING.x, z - LOOPING.z) < 16) return;
    if (Math.hypot(x + 24, z) < 24) return;               // Startplatz im Dorf frei lassen
    if (liste.some(p => Math.hypot(p.x - x, p.z - z) < 4)) return;
    liste.push({ art, x, z, y: hoehe(x, z) + hoch });
  };
  for (const s of STRASSEN) {
    const auf = (i, q) => { const p = s.stellen[Math.min(i, s.stellen.length - 1)]; return [p.x + p.dz * q, p.z - p.dx * q]; };
    for (let i = 14, nr = 0; i < s.stellen.length - 14; i += 30, nr++) {
      const q = (r() - 0.5) * (s.breite - 4);
      if (nr % 8 === 5) dazu('fluegel', ...auf(i, q), 1.3); else if (nr % 2) dazu('blitz', ...auf(i, q)); else for (let k = 0; k < 5; k++) dazu('stern', ...auf(i + k * 3, q));
    }
  }
  for (const p of RAMPEN) for (const [l, h] of [[p.auf + 6, 3.2], [p.auf + 13, 3.4], [p.auf + 20, 2.6]])
    dazu('stern', p.x + Math.sin(p.w) * l, p.z + Math.cos(p.w) * l, h);
  // Sterne auf der Anfahrt zu jeder Rampe
  for (const p of RAMPEN) for (let l = 12; l <= 32; l += 5) dazu('stern', p.x - Math.sin(p.w) * l, p.z - Math.cos(p.w) * l);
  // Ein Blitz vor jeder Looping-Einfahrt
  for (const t of [1, -1]) {
    const s = Math.sin(LOOPING.w), c = Math.cos(LOOPING.w), q = -t * LOOPING.versatz / 2;
    dazu('blitz', LOOPING.x - s * t * 62 + c * q, LOOPING.z - c * t * 62 - s * q);
  }
  // Schatz auf dem Grund des Sees
  if (imSee) for (let i = 0; i < 9; i++) { const a = i * 0.698, r = SEE.r * 0.24; dazu('stern', SEE.x + Math.sin(a) * r, SEE.z + Math.cos(a) * r); }
  // In jeder Höhle: Truhe am Rand, Sterne im Halbkreis davor
  for (const h of new Gewoelbe().liste) if (h.art === 'hoehle') {
    const m = h.st[h.bauchStelle], k = m.W / 15, ort = (l, q) => [m.x + m.dx * l + m.dz * q, m.z + m.dz * l - m.dx * q];
    dazu('schatz', ...ort(0, m.W - 4.5), 0.7); for (let i = 0; i < 6; i++) { const a = 0.25 + i * 0.53; dazu('stern', ...ort(Math.cos(a) * 9, (-4 - Math.sin(a) * 6) * k)); }
  }
  return liste;
}

export class Sammlung {
  /** imSee = auch Sterne auf den Grund des Sees legen */
  constructor(imSee = false) { this.dinge = plaetze(imSee).map(p => ({ ...p, weg: 0 })); this.boosts = 1; this.sterne = 0; this.gesamt = 0; this.fluegel = 0; }
  /** Einmal je Bild aufrufen; liefert die Ereignisse dieses Bildes. */
  schritt(dt, f) {
    const ereignisse = [], weit = f.kraft?.art === 'magnet' ? MAGNET : 2.4;
    for (const d of this.dinge) {
      if (d.weg > 0) { d.weg = Math.max(0, d.weg - dt); continue; }
      if (Math.abs(d.x - f.x) > weit || Math.abs(d.z - f.z) > weit || Math.hypot(d.x - f.x, d.z - f.z) > weit || Math.abs(d.y - 0.8 - f.y) > (weit > 3 ? 9 : 2.2)) continue;
      if (d.art === 'blitz') {
        if (this.boosts >= BOOST.vorrat) continue;       // voll: liegen lassen
        this.boosts++;
      } else if (d.art === 'fluegel') {
        if (this.fluegel >= FLUG.paare) continue;
        this.fluegel++;
      } else if (d.art === 'schatz') this.sterne += SCHATZ;
      else if (this.sterne++, ++this.gesamt % STERNE_FUER_BOOST === 0) {   // Boost zählt alle je gesammelten Sterne
        this.boosts = Math.min(BOOST.vorrat, this.boosts + 1);
        ereignisse.push({ art: 'sternboost' });
      }
      d.weg = WIEDER[d.art];
      ereignisse.push({ art: d.art, ding: d });
    }
    f.fluegelBereit = f.flug ? 0 : this.fluegel;
    return ereignisse;
  }
  /** Kauft ein Paar Flugzeugflügel. Liefert null, wenn es geklappt hat, sonst den Grund. */
  kaufe(f) {
    if (f.flug) return 'fliegt';
    if (this.fluegel >= FLUG.paare) return 'voll';
    if (this.sterne < FLUEGEL_PREIS) return 'zuwenig';
    this.sterne -= FLUEGEL_PREIS; this.fluegel++;
    return null;
  }
  /** Ein Flug verbraucht alle Paare: je mehr, desto länger. */
  abgehoben() { this.fluegel = 0; }
  /** Zündet einen Boost, falls einer da ist. */
  zuende(f) {
    if (!this.boosts || f.boost > 0.3) return false;
    this.boosts--; f.zuendeBoost();
    return true;
  }
}

// Stafetten: mehrere Tore hintereinander, die wie eine grüne Welle versetzt schwingen oder stampfen.
// Wer das erste Tor abpasst und dann das Tempo auf dem Schild hält, kommt durch alle. Reine Rechnung, ohne Browser testbar.
import { STRASSEN, hoehe } from './gelaende.js';

export const STAFETTE = { sterne: 8, sicht: 85 };
/** Stampfer: T = Sekunden je Hub, tief und hoch = Unterkante in Metern, lang = Länge in Fahrtrichtung, platt = Sekunden, die das Auto platt bleibt */
export const STAMPFER = { T: 3.2, tief: 0.35, hoch: 4.4, lang: 2.2, platt: 2.2 };
// [Art, Straße, erste Stelle, Stellen zwischen zwei Toren, Anzahl, Tempo in km/h]; alles auf der Panoramastraße
const PLAN = [['pendel', 8, 122, 10, 5, 70], ['stampfer', 8, 1184, 12, 5, 50]];
const FREI = 0.35;                        // Mitte der Zeit, in der ein Stampfer oben ist (Anteil am Hub)

/** Unterkante des Stampfers beim Anteil a (0 bis 1) eines Hubs: lange oben, kracht herunter, fährt langsam hoch. */
export function hub(a) {
  const { tief, hoch } = STAMPFER, h = hoch - tief;
  return a < 0.7 ? hoch : a < 0.76 ? hoch - h * ((a - 0.7) / 0.06) ** 2 : a < 0.86 ? tief : tief + h * (a - 0.86) / 0.14;
}
const rund = (d, ganz) => d - Math.round(d / ganz) * ganz;

export class Stafette {
  /** takt = Winkeltempo der Abrissbirnen aus parcours.js */
  constructor([art, strasse, von, abstand, anzahl, soll], takt) {
    Object.assign(this, { art, soll, richtung: 1, lauf: null, angesagt: false, nah: false });
    const st = STRASSEN[strasse].stellen, v = soll / 3.6, ganz = art === 'pendel' ? 2 * Math.PI : 1;
    this.tore = Array.from({ length: anzahl }, (_, i) => {
      const p = st[von + i * abstand], y = hoehe(p.x, p.z);
      return { x: p.x, z: p.z, y, w: Math.atan2(p.dx, p.dz), s: p.s, halb: STRASSEN[strasse].breite / 2 + 2.6, phase: 0, pause: 0, nr: i, stafette: this, a: 0, unten: STAMPFER.hoch, krach: false, frei: true };
    });
    this.ganz = ganz;
    // Zeitversatz: Beim Solltempo steht jedes Tor bei der Ankunft gleich. Die Birnen sind dann links, weg von der eigenen Spur.
    this.versatz = (i, d) => { const t = Math.abs(this.tore[i].s - this.tore[d > 0 ? 0 : anzahl - 1].s) / v; return art === 'pendel' ? d * Math.PI / 2 - takt * t : FREI - t / STAMPFER.T; };
    this.tore.forEach((t, i) => { t.phase = this.versatz(i, 1); });
  }
  get erstes() { return this.tore[this.richtung > 0 ? 0 : this.tore.length - 1]; }
  #lage(t, f) { const dx = f.x - t.x, dz = f.z - t.z, s = Math.sin(t.w), c = Math.cos(t.w); return [dx * s + dz * c, dx * c - dz * s]; }
  /** Einmal je Bild; zeit = Uhr des Parcours. Zählt die Tore und bewegt die Stampfer. */
  schritt(dt, zeit, f) {
    const ereignisse = [], { tore } = this, N = tore.length, weit = t => Math.hypot(t.x - f.x, t.z - f.z), a = weit(tore[0]), b = weit(tore[N - 1]);
    // Die Welle läuft immer in die Richtung, aus der das Auto kommt
    if (!this.lauf && Math.min(a, b) > 14) this.richtung = a < b ? 1 : -1;
    tore.forEach((t, i) => {
      t.phase += rund(this.versatz(i, this.richtung) - t.phase, this.ganz) * (1 - Math.exp(-dt * 2.5)); t.pause = Math.max(0, t.pause - dt);
      if (this.art === 'stampfer') { t.a = ((zeit / STAMPFER.T + t.phase) % 1 + 1) % 1; const vorher = t.unten; t.unten = hub(t.a); t.krach = vorher > STAMPFER.tief && t.unten === STAMPFER.tief; t.frei = t.a < 0.62; }
    });
    const e = this.erstes, hin = ((e.x - f.x) * Math.sin(f.w) + (e.z - f.z) * Math.cos(f.w)) / (weit(e) || 1);
    this.nah = !!this.lauf || (weit(e) < STAFETTE.sicht && hin > 0.75);
    if (!this.nah && Math.min(a, b) > STAFETTE.sicht + 20) this.angesagt = false;
    if (this.nah && !this.angesagt) { this.angesagt = true; ereignisse.push({ art: 'stafettensicht', stafette: this }); }
    if (this.lauf) this.lauf.zeit += dt;
    for (const t of tore) {
      const [l, q] = this.#lage(t, f), vorher = t.vorher; t.vorher = l;
      if (vorher === undefined || vorher * l > 0 || Math.abs(l - vorher) > 8 || Math.abs(q) > t.halb || f.y > t.y + 8) continue;
      const d = l > vorher ? 1 : -1, j = d > 0 ? t.nr : N - 1 - t.nr;
      if (j === 0) this.lauf = { richtung: d, zeit: 0, tor: 1 };
      else if (this.lauf?.richtung === d && this.lauf.tor === j) this.lauf.tor++;
      else { this.lauf = null; continue; }
      ereignisse.push(this.lauf.tor === N ? { art: 'stafette', stafette: this } : { art: 'stafettentor', nummer: this.lauf.tor, von: N });
      if (this.lauf.tor === N) this.lauf = null;
    }
    if (this.lauf && Math.min(...tore.map(weit)) > 30) this.lauf = null;
    return ereignisse;
  }
  /** Ein Tor hat getroffen: Lauf vorbei, mit Tipp zum Tempo. */
  treffer(t, f) {
    const L = this.lauf, erst = this.tore[(L?.richtung ?? 1) > 0 ? 0 : this.tore.length - 1], v = (L && L.tor > 1 ? Math.abs(t.s - erst.s) / Math.max(0.5, L.zeit) : f.tempo) * 3.6;
    this.lauf = null; return v > this.soll * 1.08 ? 'schnell' : v < this.soll * 0.92 ? 'langsam' : 'knapp';
  }
  /** Steht das Auto unter einem Stampfer, der zu tief ist? Liefert das Tor. */
  trifft(f) {
    if (this.art !== 'stampfer') return null;
    return this.tore.find(t => { if (t.pause || t.unten > 1.5 || f.y > t.y + t.unten + 1.8) return false; const [l, q] = this.#lage(t, f); return Math.abs(l) < STAMPFER.lang / 2 + 1 && Math.abs(q) < t.halb - 0.6; }) ?? null;
  }
}
export const stafetten = takt => PLAN.map(p => new Stafette(p, takt));

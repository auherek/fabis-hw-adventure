// Tunnel und Höhle: Hügel, die über der Straße stehen und innen hohl sind. Reine Rechnung, ohne Browser testbar.
// Röhren dürfen sich verzweigen: Innen gilt überall die Vereinigung aller Röhren.
// Das Höhenfeld kennt nur eine Höhe je Ort. Deshalb entscheidet hier die Höhe des Autos, ob es drinnen oder oben auf dem Hügel fährt.
import { STRASSEN, bodenHoehe, misch, klemm, weich } from './gelaende.js';

// W = halbe Breite innen, H = Höhe innen, bauch = zusätzliche Breite und Höhe rund um mitte (Anteil der Länge)
// ast = zweigt ab: Das Ende ohne Portal (offen) liegt auf der Mitte einer anderen Röhre. Die Hauptröhre steht in der Liste davor.
const PLAN = [
  { art: 'tunnel', name: 'Waldtunnel', strasse: 0, von: 806, bis: 912, W: 7.5, H: 7.4 },
  { art: 'tunnel', name: 'Abzweig Panoramastraße', ast: true, strasse: 10, von: 0, bis: 62, W: 6.3, H: 6.6, offen: [false, true] },
  { art: 'tunnel', name: 'Südtunnel', strasse: 0, von: 104, bis: 214, W: 7.5, H: 7.4 },
  { art: 'tunnel', name: 'Abzweig Dorf', ast: true, strasse: 4, von: 104, bis: 148, W: 6.3, H: 6.6, offen: [true, false] },
  { art: 'tunnel', name: 'Gabeltunnel', strasse: 8, von: 532, bis: 684, W: 7.5, H: 7.4 },
  { art: 'hoehle', name: 'Kristallstollen', ast: true, strasse: 9, von: 0, bis: 116, W: 6.3, H: 6.6, bauch: [7, 4.5], mitte: 0.7, offen: [false, true] },
  { art: 'hoehle', name: 'Kristallhöhle', strasse: 7, von: 64, bis: 98, W: 6, H: 6.4, bauch: [9, 5] },
];
export const UEBER = 3.2, DICK = 7;      // Hügel: so viel höher und breiter als der Hohlraum
const RUND = 0.8;                         // unter 1 = steilere Wände, mehr Platz am Rand
const FELD = 16, NICHTS = [];
const LUECKE = 1;                         // so weit unter der Hügelfläche gilt ein Auto als drinnen

/** Punkt des Innenbogens beim Winkel a (0 bis Pi): [quer, hoch]. */
export const bogen = (s, a) => [s.W * Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** RUND, s.H * Math.abs(Math.sin(a)) ** RUND];
/** Innenhöhe über der Straße bei der Lage q. */
export const deckenHoehe = (s, q) => s.H * Math.max(0, 1 - Math.min(1, Math.abs(q) / s.W) ** (2 / RUND)) ** (RUND / 2);
/** Höhe des Hügels über der Straße. */
export const huegel = (s, q) => (s.H + UEBER) * (1 - (q / s.R) ** 2);

/** Wie weit liegt ein Punkt außerhalb des Hohlraums (über 0) oder darin (unter 0)? h = Höhe über der Straße. */
const innenMass = (s, q, h) => (Math.abs(q) / s.W) ** (2 / RUND) + (Math.max(0, h) / s.H) ** (2 / RUND) - 1;

export class Gewoelbe {
  constructor() {
    this.liste = PLAN.map(p => {
      const { bauch = [0, 0], mitte = 0.5, offen = [true, true] } = p;
      const st = STRASSEN[p.strasse].stellen.slice(p.von, p.bis + 1).map((q, i, l) => {
        const t = i / (l.length - 1), b = weich(mitte - 0.5, mitte - 0.15, t) * weich(Math.min(1, mitte + 0.5), mitte + 0.15, t), W = p.W + bauch[0] * b;
        return { ...q, y: bodenHoehe(q.x, q.z), W, H: p.H + bauch[1] * b, R: W + DICK };
      }), R = Math.max(...st.map(q => q.R));
      return { ...p, bauch, offen, st, R, bauchStelle: Math.round(mitte * (st.length - 1)) };
    });
    // Raster: Zelle → [Röhre, erste, letzte Stelle in der Nähe]. So bleibt die Suche auch bei langen Tunneln kurz.
    this.raster = new Map();
    for (const g of this.liste) g.st.forEach((p, i) => {
      const r = g.R + 5;
      for (let a = Math.floor((p.x - r) / FELD); a <= Math.floor((p.x + r) / FELD); a++) for (let b = Math.floor((p.z - r) / FELD); b <= Math.floor((p.z + r) / FELD); b++) {
        const n = a * 1000 + b, l = this.raster.get(n) ?? this.raster.set(n, []).get(n), e = l.find(e => e[0] === g); if (e) e[2] = i; else l.push([g, i, i]);
      }
    });
  }
  #nahe(x, z) { return this.raster.get(Math.floor(x / FELD) * 1000 + Math.floor(z / FELD)) ?? NICHTS; }
  /** Lage von (x, z) zu einer Röhre: { g, q = quer, s = Maße dort } oder null, wenn der Punkt davor, dahinter oder neben dem Hügel liegt. */
  #lage([g, von, bis], x, z, weit = 0) {
    let k = 0, d = Infinity; const { st } = g;
    for (let i = von; i <= bis; i++) { const e = (st[i].x - x) ** 2 + (st[i].z - z) ** 2; if (e < d) { d = e; k = i; } }
    const p = st[k], l = (x - p.x) * p.dx + (z - p.z) * p.dz, q = (x - p.x) * p.dz - (z - p.z) * p.dx;
    if (Math.abs(q) >= p.R + 1 + weit) return null;
    const n = st[k + (l < 0 ? -1 : 1)]; if (!n && Math.abs(l) > 0.01) return null;
    const t = n ? klemm(Math.abs(l) / Math.hypot(n.x - p.x, n.z - p.z), 0, 1) : 0, s = { dx: p.dx, dz: p.dz };
    for (const m of ['y', 'W', 'H', 'R']) s[m] = n ? misch(p[m], n[m], t) : p[m];
    return Math.abs(q) < s.R + weit ? { g, q, s } : null;
  }
  /** Wo liegt (x, z) in einem Hügel? null außerhalb, sonst { g, q, s, decke, dach } mit absoluten Höhen; wo sich Röhren treffen, zählt der größere Raum. */
  ort(x, z) {
    let o = null, decke = -Infinity, dach = -Infinity, eng = Infinity;
    for (const g of this.#nahe(x, z)) {
      const l = this.#lage(g, x, z); if (!l) continue;
      const { q, s } = l, e = Math.abs(q) / s.W; decke = Math.max(decke, s.y + deckenHoehe(s, q)); dach = Math.max(dach, s.y + huegel(s, q));
      if (!o || (eng >= 1 && e < eng)) { o = l; eng = e; }                       // im Hauptraum hat die Hauptröhre Vorrang
    }
    return o && { ...o, decke, dach };
  }
  /** Ist etwas in der Höhe y an dieser Stelle drinnen (und nicht auf dem Hügel)? */
  static drin(o, y) { return !!o && y <= o.dach - LUECKE; }
  /** Steht ein Kreis (x, z, r) an der Wand? Liefert Richtung nach innen und Tiefe wie bei einem Hindernis, sonst null. */
  wand(x, z, r) {
    let platz = -Infinity, best;
    for (const g of this.#nahe(x, z)) { const l = this.#lage(g, x, z); if (l && l.s.W - Math.abs(l.q) > platz) { platz = l.s.W - Math.abs(l.q); best = l; } }
    if (!best || platz >= r) return null;
    const v = -Math.sign(best.q); return { nx: best.s.dz * v, nz: -best.s.dx * v, t: r - platz };
  }
  /** Mauern links und rechts neben jedem Portal, für Autos, die von außen dagegen fahren. */
  portale() {
    const l = [];
    for (const { st, offen } of this.liste) [0, st.length - 1].forEach((k, ende) => {
      if (!offen[ende]) return;
      const s = st[k], w = Math.atan2(s.dx, s.dz), hx = DICK / 2 - 0.6, rein = ende ? -0.8 : 0.8;
      for (const seite of [-1, 1]) { const q = seite * (s.W + hx); l.push({ x: s.x + s.dz * q + s.dx * rein, z: s.z - s.dx * q + s.dz * rein, w, hx, hz: 0.8, oben: s.y + s.H, fels: true }); }
    });
    return l;
  }
  /** Für das Zeichnen: Liegt der Punkt außerhalb der anderen Röhren (über 0)? Das Netz wird an der Null abgeschnitten. */
  ausserhalb(g, innen) {
    return p => {
      let v = 1;
      for (const a of this.#nahe(p[0], p[2])) { if (a[0] === g) continue; const l = this.#lage(a, p[0], p[2], innen ? 0 : 4); if (l) v = Math.min(v, innen ? innenMass(l.s, l.q, p[1] - l.s.y) : p[1] - l.s.y - huegel(l.s, l.q) + 0.35); }
      return v;
    };
  }
  /** Kreise, die für Häuser und Pflanzen gesperrt sind. */
  belegt() { return this.liste.flatMap(g => g.st.filter((_, i) => i % 4 === 0).map(p => ({ x: p.x, z: p.z, r: p.R + 1 }))); }
}

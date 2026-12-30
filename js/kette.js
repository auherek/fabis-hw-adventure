// Geheimnisse abseits der Straßen: Eine versteckte Platte löst eine Kettenreaktion aus (Domino, Kugelbahn, Wippe, Glocke, Aufzug),
// am Ende passiert etwas mit dem Auto. Reine Rechnung, ohne Browser testbar.
import { GEHEIM, bodenHoehe, klemm, misch, weich } from './gelaende.js';

export const KETTE = { platte: 2.1, steine: 26, takt: 0.1, stein: 2, rollt: 3.4, wippt: 1.2, hebt: 2.4, hoch: 7, sinkt: 2, ruhe: 25, abstand: 45, neu: 15, wieder: 3 };
/** Was am Ende passiert; dauer = Sekunden, die das neue Aussehen bleibt */
export const FINALE = {
  katapult: { name: 'Das geheime Katapult', dauer: 0, vor: 31, hoch: 24 },
  regenbogen: { name: 'Die Regenbogendusche', dauer: 60 },
  mini: { name: 'Der Schrumpfstrahl', dauer: 45, gross: 0.45 },
};
const PI = Math.PI;

export class Kette {
  constructor({ x, z, w, finale }, nr) {
    Object.assign(this, { x, z, w, finale, nr, r: 19, y: bodenHoehe(x, z), zeit: -1, ab: 0, pause: 0, hub: 0, fertig: false });
    const s = Math.sin(w), c = Math.cos(w), ort = (a, r) => [x + s * r * Math.cos(a) + c * r * Math.sin(a), z + c * r * Math.cos(a) - s * r * Math.sin(a)];
    // Dominosteine in einer Spirale um die Platte, gleichmäßig verteilt; das Viertel vorn rechts bleibt als Einfahrt frei
    const linie = Array.from({ length: 200 }, (_, i) => ort(i / 199 * 1.5 * PI, misch(4.6, 11.5, i / 199))), weg = [0]; for (let i = 1; i < 200; i++) weg.push(weg[i - 1] + Math.hypot(linie[i][0] - linie[i - 1][0], linie[i][1] - linie[i - 1][1]));
    this.steine = Array.from({ length: KETTE.steine }, (_, i) => {
      const k = Math.min(198, Math.max(0, weg.findIndex(v => v >= weg.at(-1) * i / (KETTE.steine - 1)))), [a, b] = linie[k], [e, d] = linie[k + 1];
      return { x: a, z: b, y: bodenHoehe(a, b), w: Math.atan2(e - a, d - b) };
    });
    this.luecke = weg.at(-1) / (KETTE.steine - 1);
    // Kugelbahn außen herum, mit zwei Hügeln nach unten
    const N = 90; this.bahn = Array.from({ length: N + 1 }, (_, i) => { const t = i / N, [a, b] = ort((1.47 + 1.3 * t) * PI, 14.6); return { x: a, z: b, y: Math.max(this.y + misch(6, 0.9, t) + 0.7 * Math.sin(t * 4 * PI) * (1 - t), bodenHoehe(a, b) + 0.7) }; });
    const e = this.bahn[N], v = this.bahn[N - 1]; this.wippe = { x: e.x, z: e.z, y: bodenHoehe(e.x, e.z), w: Math.atan2(e.x - v.x, e.z - v.z) };
    // Beginn der einzelnen Teile in Sekunden
    const Z = this.zeiten = { domino: 0.7 }; Z.kugel = Z.domino + KETTE.steine * KETTE.takt + 0.3; Z.wippe = Z.kugel + KETTE.rollt; Z.glocke = Z.wippe + 0.55; Z.lift = Z.wippe + KETTE.wippt; Z.finale = Z.lift + KETTE.hebt + 0.5; Z.ende = Z.finale + KETTE.sinkt;
  }
  get laeuft() { return this.zeit >= 0 && !this.fertig; }
  /** Neigung eines Dominosteins: 0 steht, er lehnt am Ende auf dem nächsten. */
  neigung(i) {
    const t = this.zeit - this.zeiten.domino - (i - this.ab) * KETTE.takt; if (this.zeit < 0 || i < this.ab || t <= 0) return 0;
    const liegt = i === KETTE.steine - 1 ? PI / 2 - 0.08 : 1.22; return liegt * Math.min(1, (t / 0.42) ** 2);
  }
  /** Ort der Kugel. */
  kugel() {
    const t = klemm((this.zeit - this.zeiten.kugel) / KETTE.rollt, 0, 1), n = (0.35 * t + 0.65 * t * t) * (this.bahn.length - 1), i = Math.min(this.bahn.length - 2, Math.floor(n)), a = this.bahn[i], b = this.bahn[i + 1], u = n - i;
    return { x: misch(a.x, b.x, u), y: misch(a.y, b.y, u) + 0.75, z: misch(a.z, b.z, u), weg: n / this.bahn.length };
  }
  /** Höhe des Gewichts, das die Wippe zur Glocke hochwirft. */
  gewicht() { const t = this.zeit - this.zeiten.wippe; return t <= 0 || t >= 1.1 ? 0 : 5 * (1 - ((t - 0.55) / 0.55) ** 2); }
  /** Wohin die Kamera schaut. */
  blick() {
    const Z = this.zeiten, t = this.zeit;
    if (t < Z.domino || t >= Z.lift) return { x: this.x, y: this.y + this.hub + 1, z: this.z };
    if (t < Z.kugel) { const s = this.steine[klemm(Math.floor(this.ab + (t - Z.domino) / KETTE.takt), 0, KETTE.steine - 1)]; return { x: s.x, y: s.y + 1, z: s.z }; }
    if (t < Z.wippe) return this.kugel();
    return { x: this.wippe.x, y: this.wippe.y + 2.5, z: this.wippe.z };
  }
  #start(ab) { this.zeit = 0; this.ab = ab; this.fertig = false; this.gehoert = 0; }
  /** Einmal je Bild; hält das Auto auf der Platte fest, hebt es hoch und liefert die Ereignisse. */
  schritt(dt, f) {
    const l = [], Z = this.zeiten, weit = Math.hypot(f.x - this.x, f.z - this.z), melde = (art, mehr) => l.push({ art, kette: this, ...mehr });
    if (this.zeit < 0) {
      if (weit > this.r || f.flug || Math.abs(f.y - this.y) > 3.5) return l;
      if (weit < KETTE.platte && f.amBoden) { this.#start(0); this.#halte(f); melde('kettenstart'); return l; }
      // Wer einen Stein umfährt, stößt die Reihe von dort aus an
      const i = this.steine.findIndex(s => Math.hypot(s.x - f.x, s.z - f.z) < 1.5 && Math.abs(s.y - f.y) < 2);
      if (i >= 0) { this.#start(i); this.zeit = Z.domino; melde('dominostart'); }
      return l;
    }
    const vorher = this.zeit; this.zeit += dt; const jetzt = t => vorher < t && this.zeit >= t;
    if (this.fertig) { if (this.zeit > Z.ende + KETTE.ruhe && weit > KETTE.abstand) { this.zeit = -1; this.fertig = false; } return l; }
    // Von einem späteren Stein aus wird die Wartezeit bis zur Kugel kürzer
    if (this.ab && vorher < Z.kugel) { const rest = Z.domino + (KETTE.steine - this.ab) * KETTE.takt + 0.3; if (this.zeit >= rest) { this.zeit = Z.kugel; melde('kugel'); return l; } }
    const n = klemm(Math.floor((this.zeit - Z.domino) / KETTE.takt) + 1, 0, KETTE.steine - this.ab); if (n > this.gehoert && this.zeit < Z.kugel) { this.gehoert = n; melde('klack', { nummer: n + this.ab, stein: this.steine[Math.min(KETTE.steine - 1, n + this.ab - 1)] }); }
    for (const art of ['kugel', 'wippe', 'glocke', 'lift']) if (jetzt(Z[art])) melde(art);
    if (jetzt(Z.lift) && !f.halt && weit < KETTE.platte + 0.6 && f.amBoden && Math.abs(f.y - this.y) < 2) this.#halte(f);
    this.hub = KETTE.hoch * weich(0, KETTE.hebt, this.zeit - Z.lift) * (1 - weich(0, KETTE.sinkt, this.zeit - Z.finale));
    const drauf = f.halt === this;
    if (drauf) { const k = 1 - Math.exp(-dt * 6); f.x += (this.x - f.x) * k; f.z += (this.z - f.z) * k; f.y = this.y + 0.25 + this.hub; }
    if (jetzt(Z.finale)) {
      melde('finale', { drauf, finale: this.finale });
      if (drauf && this.finale === 'katapult') {
        const F = FINALE.katapult, s = Math.sin(this.w), c = Math.cos(this.w); f.halt = null; f.w = this.w;
        Object.assign(f, { vx: s * F.vor, vz: c * F.vor, vy: F.hoch * Math.sqrt(Math.max(0.6, f.umwelt.schwerkraft)), amBoden: false, vonRampe: false, wirbel: { zeit: 0, dauer: 2.6, um: 3 } }); f.y += 0.4;
      }
    }
    if (this.zeit >= Z.ende) { this.hub = 0; this.fertig = true; if (f.halt === this) { f.halt = null; f.y = bodenHoehe(f.x, f.z); melde('kettenende'); } }
    return l;
  }
  #halte(f) { Object.assign(f, { halt: this, vx: 0, vy: 0, vz: 0, lenk: 0, boost: 0, rutscht: 0, quer: 0, laengs: 0, luftzeit: 0, neben: false }); }
  /** Dünne Pfosten der Bahn und der Glocke, an denen ein Auto anstößt. */
  pfosten() { return [...this.bahn.filter((_, i) => i % 10 === 0 && i < 85), this.wippe].map(p => ({ x: p.x, z: p.z, r: 0.25, oben: p.y + 2, pfosten: true })); }
}
export const ketten = () => GEHEIM.map((g, i) => new Kette(g, i));

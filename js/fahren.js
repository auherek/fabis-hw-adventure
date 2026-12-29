// Fahrphysik: bewusst einfach und gutmütig ("Spielzeug-Gefühl"), ohne Browser testbar.
import { BAUM } from './baeume.js';
import { hoehe, bodenHoehe, aufRampe, abstandStrasse, naechsteStelle, klemm, SEE, RAND, LOOPING, loopingSpur } from './gelaende.js';

export const SCHRITT = 1 / 120;
const G = 20;                // kräftiger als echt, damit Sprünge knackig bleiben
const G_LOOPING = 9;         // im Looping milder, sonst schaffen ihn nur die schnellsten Autos
export const BOOST = { dauer: 2.6, tempo: 1.45, kraft: 24, vorrat: 3 };
/** Dauer mit einem Paar Flügel, je weiteres Paar kommt extra dazu; hoechstens = Meter über dem Boden, grenze = nach so vielen Sekunden ist in jedem Fall Schluss. */
export const FLUG = { dauer: 9, extra: 5, laengstens: 20, grenze: 45, paare: 3, tempo: 27, hoechstens: 38 };
/** Atemluft in Sekunden: dauer = voller Vorrat, blase = Zugabe je Luftblase, knapp = ab hier wird gewarnt. */
export const LUFT = { dauer: 15, blase: 5, knapp: 5 };
const NASS = { schwer: 0.35, tempo: 0.7 };        // unter Wasser: leichter und langsamer
const HAFT_HOEHE = 0.15;     // so dicht am Boden greifen die Räder noch

/** Hindernisse in einem groben Raster, damit nur nahe geprüft werden. */
export class Hindernisse {
  constructor() { this.zellen = new Map(); }
  static schluessel(i, k) { return i * 1000 + k; }
  /** Kreis {x,z,r} oder gedrehtes Rechteck {x,z,w,hx,hz}; oben = Höhe der Oberkante */
  dazu(h) {
    const r = h.r ?? Math.hypot(h.hx, h.hz);
    for (let i = Math.floor((h.x - r - 3) / 20); i <= Math.floor((h.x + r + 3) / 20); i++)
      for (let k = Math.floor((h.z - r - 3) / 20); k <= Math.floor((h.z + r + 3) / 20); k++) {
        const s = Hindernisse.schluessel(i, k);
        if (!this.zellen.has(s)) this.zellen.set(s, []);
        this.zellen.get(s).push(h);
      }
  }
  nahe(x, z) { return this.zellen.get(Hindernisse.schluessel(Math.floor(x / 20), Math.floor(z / 20))) ?? []; }
}

/** Eindringtiefe und Richtung eines Kreises (x,z,r) in ein Hindernis, sonst null. */
function beruehrung(h, x, z, r) {
  const dx = x - h.x, dz = z - h.z;
  if (h.r !== undefined) {
    const d = Math.hypot(dx, dz), t = r + h.r - d;
    return t > 0 ? { nx: d ? dx / d : 1, nz: d ? dz / d : 0, t } : null;
  }
  const s = Math.sin(h.w), c = Math.cos(h.w);
  const lx = dx * c - dz * s, lz = dx * s + dz * c;       // in Hausrichtung
  const px = klemm(lx, -h.hx, h.hx), pz = klemm(lz, -h.hz, h.hz);
  let ex = lx - px, ez = lz - pz, d = Math.hypot(ex, ez), t;
  if (d > 0) { t = r - d; if (t <= 0) return null; ex /= d; ez /= d; }
  else if (h.hx - Math.abs(lx) < h.hz - Math.abs(lz)) { ex = Math.sign(lx) || 1; ez = 0; t = h.hx - Math.abs(lx) + r; }
  else { ex = 0; ez = Math.sign(lz) || 1; t = h.hz - Math.abs(lz) + r; }
  return { nx: ex * c + ez * s, nz: -ex * s + ez * c, t };
}

export class Fahrzeug {
  /** werte: { tempo (m/s), kraft (m/s²), grip, gelaende 0..1, radstand, spur, radius } */
  constructor(werte, hindernisse = new Hindernisse(), umwelt = {}) {
    this.umwelt = { schwerkraft: 1, griff: 1, eis: 1, see: 'tauchen', ...umwelt };       // siehe themen.js
    this.strecke = null;                       // Achterbahn der Welt, siehe bahn.js
    this.werte = werte;
    this.hindernisse = hindernisse;
    this.setze(0, 0, 0);
  }
  setze(x, z, w) {
    Object.assign(this, { x, z, y: hoehe(x, z), vx: 0, vy: 0, vz: 0, w, lenk: 0, laengs: 0, quer: 0, amBoden: true, luftzeit: 0, rutscht: 0, neben: false, looping: null, boost: 0, flug: null, fluegelBereit: 0, zielhoehe: null, vonRampe: false, tauch: null, bahn: null });
    this.ereignisse = [];
  }
  /** Auf die nächste Straße zurück, möglichst in der bisherigen Richtung. */
  zurueckAufStrasse() {
    const q = naechsteStelle(this.x, this.z);
    const vor = q.dx * Math.sin(this.w) + q.dz * Math.cos(this.w) >= 0 ? 1 : -1;
    // rechte Fahrspur; rechts von (dx,dz) ist (-dz,dx)
    const seite = q.strasse.art === 'erde' ? 0 : q.strasse.breite / 4;
    this.setze(q.x - q.dz * vor * seite, q.z + q.dx * vor * seite, Math.atan2(q.dx * vor, q.dz * vor));
  }
  get tempo() { return this.bahn ? this.bahn.v : this.looping ? Math.abs(this.looping.v) : Math.hypot(this.vx, this.vz); }
  zuendeBoost() { this.boost = BOOST.dauer; }

  schritt(dt, { gas = 0, bremse = 0, lenk = 0, hand = false }) {
    const a = this.werte;
    if (this.boost > 0) { this.boost = Math.max(0, this.boost - dt); if (!bremse) gas = 1; }
    if (this.bahn) { this.#aufBahn(dt, gas, bremse); return; }
    if (this.looping) { this.#imLooping(dt, gas, bremse); return; }
    this.lenk += klemm(lenk - this.lenk, -5 * dt, 5 * dt);
    if (this.flug) { this.#fliegen(dt, gas, bremse); return; }
    const schub = this.boost > 0 && !bremse;
    const s = Math.sin(this.w), c = Math.cos(this.w);
    // Neigung über die Länge des Autos gemessen, das glättet kleine Kanten
    const nx = (hoehe(this.x - 1.2, this.z) - hoehe(this.x + 1.2, this.z)) / 2.4;
    const nz = (hoehe(this.x, this.z - 1.2) - hoehe(this.x, this.z + 1.2)) / 2.4;
    this.neben = abstandStrasse(this.x, this.z) > 0.8;

    if (this.amBoden) {
      let vf = this.vx * s + this.vz * c, vr = -this.vx * c + this.vz * s;   // vorwärts, nach rechts
      const vorher = vf;
      const untergrund = this.neben ? a.gelaende : 1;
      const spitze = a.tempo * (schub ? Math.max(untergrund, 0.8) * BOOST.tempo : untergrund) * (this.tauch ? NASS.tempo : 1);
      if (gas) vf += gas * a.kraft * (0.55 + 0.45 * untergrund) * Math.max(0, 1 - Math.max(0, vf) / spitze) * (vf < 0 ? 2 : 1) * dt;
      if (schub && vf < spitze) vf += BOOST.kraft * dt;
      if (bremse) vf = vf > 0.3 ? Math.max(0, vf - bremse * 24 * dt) : vf - bremse * a.kraft * 0.7 * Math.max(0, 1 + vf / 9) * dt;
      if (hand) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 9 * dt);
      if (vf > spitze) vf -= (vf - spitze) * 1.5 * dt;
      // Rollwiderstand; am Hang hält er das Auto fest, solange niemand Gas gibt
      const roll = (gas || bremse ? 0.3 : 2.6) * dt;
      vf += 0.55 * G * (nx * s + nz * c) * dt * (gas || bremse || Math.abs(vf) > 2 ? 1 : 0);
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), roll);

      const eis = this.umwelt.eis < 1 && this.y < SEE.y + 0.1 && Math.hypot(this.x - SEE.x, this.z - SEE.z) < SEE.r + 20 ? this.umwelt.eis : 1;
      const griff = hand ? 1.5 : a.grip * (this.neben ? 0.6 : 1) * this.umwelt.griff * eis;
      vr *= Math.exp(-griff * dt);
      this.rutscht = Math.abs(vr);

      const v = Math.abs(vf), einschlag = 0.6 / (1 + (v / 16) ** 1.4);
      const maxQuer = hand ? 30 : 2.6 * a.grip;
      let gier = vf * Math.tan(einschlag * this.lenk) / a.radstand;
      if (v > 1) gier = klemm(gier, -maxQuer / v, maxQuer / v);
      this.w -= gier * dt;                         // rechts lenken = Winkel wird kleiner
      this.quer = gier * vf;
      this.laengs = (vf - vorher) / dt;
      const s2 = Math.sin(this.w), c2 = Math.cos(this.w);
      this.vx = vf * s + (-vr) * c; this.vz = vf * c + vr * s;
      // Teil der Bewegung dreht direkt mit der Lenkung mit, der Rest baut sich über Grip ab
      const anteil = hand ? 0.25 : 0.75, gvx = vf * s2 - vr * c2, gvz = vf * c2 + vr * s2;
      this.vx += (gvx - this.vx) * anteil; this.vz += (gvz - this.vz) * anteil;
    } else {
      this.w -= this.lenk * 0.7 * dt;
      this.rutscht = 0; this.quer = 0; this.laengs = 0;
    }

    const vx0 = this.x, vz0 = this.z;
    this.x += this.vx * dt; this.z += this.vz * dt;
    if (this.amBoden && (this.#einfahrt(vx0, vz0) || this.#aufDieBahn(vx0, vz0))) return;
    this.#anstossen();

    // Höhe: frei fallen, bis der Boden im Weg ist. Kuppen und Rampen ergeben so von selbst Sprünge.
    this.vy -= G * this.umwelt.schwerkraft * (this.tauch ? NASS.schwer : 1) * dt;
    if (this.tauch) { const zaeh = Math.exp(-1.2 * dt); this.vy *= zaeh; if (!this.amBoden) { this.vx *= zaeh; this.vz *= zaeh; } this.luftzeit = 0; }
    this.y += this.vy * dt;
    const h = hoehe(this.x, this.z), steig = -(nx * this.vx + nz * this.vz);
    if (this.y <= h) {
      const aufprall = steig - this.vy;
      if (this.luftzeit > 0.25) this.ereignisse.push({ art: 'landung', wucht: aufprall, luftzeit: this.luftzeit });
      this.y = h;
      this.vy = Math.max(this.vy, Math.min(steig, 16));
      this.luftzeit = 0;
    }
    this.amBoden = this.y - h < HAFT_HOEHE;
    if (this.amBoden) this.vonRampe = aufRampe(this.x, this.z);
    else {
      this.luftzeit += dt;
      // Mit Flügeln wird aus dem Rampensprung ein Flug
      if (this.fluegelBereit && this.vonRampe && this.luftzeit > 0.1) {
        this.flug = { rest: FLUG.dauer + FLUG.extra * (this.fluegelBereit - 1), zeit: 0, ringe: 0 }; this.fluegelBereit = 0; this.vonRampe = false;
        this.ereignisse.push({ art: 'abgehoben' });
      }
    }
    this.#wasser(dt);
  }
  /** Im See: Je nach Welt taucht das Auto mit begrenzter Luft, wird zurückgesetzt (heiss) oder fährt einfach weiter (frei). */
  #wasser(dt) {
    const t = this.tauch, nahe = Math.hypot(this.x - SEE.x, this.z - SEE.z) < SEE.r + 25;
    if (t) {
      if (!nahe || this.y > SEE.y - 0.5) { this.tauch = null; this.ereignisse.push({ art: 'aufgetaucht' }); return; }
      t.zeit += dt; t.luft -= dt;
      if (t.luft < LUFT.knapp && !t.gewarnt) { t.gewarnt = true; this.ereignisse.push({ art: 'luftknapp' }); }
      if (t.luft <= 0) { const e = this.ereignisse; this.zurueckAufStrasse(); this.ereignisse.push(...e, { art: 'luftleer' }); }
      return;
    }
    if (!nahe || this.umwelt.see === 'frei' || this.y >= SEE.y - 0.9 || bodenHoehe(this.x, this.z) >= SEE.y - 0.9) return;
    if (this.umwelt.see === 'heiss') { this.zurueckAufStrasse(); this.ereignisse.push({ art: 'wasser' }); return; }
    if (this.flug) { this.ereignisse.push({ art: 'landung', wucht: 4, luftzeit: this.luftzeit, geflogen: true, ringe: this.flug.ringe }); this.flug = null; }
    this.tauch = { luft: LUFT.dauer, zeit: 0, gewarnt: false }; this.luftzeit = 0; this.vonRampe = false;
    this.vx *= 0.7; this.vz *= 0.7; this.vy *= 0.4;
    this.ereignisse.push({ art: 'eingetaucht' });
  }

  /** Durch das Tor auf die Achterbahn. */
  #aufDieBahn(x0, z0) {
    if (!this.strecke?.einfahrt(x0, z0, this)) return false;
    this.bahn = { s: 0, v: klemm(this.tempo, 6, 24) }; this.lenk = 0;
    this.ereignisse.push({ art: 'bahnstart' });
    this.#aufBahn(0, 0, 0);
    return true;
  }
  #aufBahn(dt, gas, bremse) {
    const b = this.bahn, { strecke } = this;
    b.v = strecke.tempo(b.s, b.v, dt, gas, bremse, this.boost > 0); b.s += b.v * dt;
    const { p, vor, oben } = strecke.lage(Math.min(b.s, strecke.laenge));
    [this.x, this.y, this.z] = p; [this.vx, this.vy, this.vz] = vor.map(v => v * b.v);
    if (oben[1] > 0.3) this.w = Math.atan2(vor[0], vor[2]);
    this.amBoden = false; this.neben = false; this.rutscht = 0; this.quer = 0; this.laengs = 0; this.luftzeit = 0;
    if (b.s >= strecke.laenge) { this.bahn = null; this.y = hoehe(this.x, this.z); this.vy = 0; this.amBoden = true; this.vonRampe = false; this.ereignisse.push({ art: 'bahnfahrt' }); }
  }

  /** Gas = steigen, loslassen = langsam sinken, Bremse = schneller sinken. Nach Ablauf gleitet das Auto sanft aus. */
  #fliegen(dt, gas, bremse) {
    const u = this.flug, zeitVorher = u.rest;
    u.zeit += dt;
    u.rest = u.zeit < FLUG.grenze ? Math.max(0, u.rest - dt) : 0;
    if (zeitVorher > 0 && !u.rest) this.ereignisse.push({ art: 'flugende' });
    this.w -= this.lenk * 1.3 * dt;
    // Am Weltrand dreht das Auto von selbst zur Mitte um
    if (Math.hypot(this.x, this.z) > RAND - 55) {
      let d = Math.atan2(-this.x, -this.z) - this.w; d = Math.atan2(Math.sin(d), Math.cos(d));
      this.w += klemm(d * 3, -2, 2) * dt;
    }
    const v = Math.hypot(this.vx, this.vz), soll = FLUG.tempo * (this.boost > 0 ? 1.6 : 1), neu = v + (soll - v) * (1 - Math.exp(-1.5 * dt));
    this.vx = Math.sin(this.w) * neu; this.vz = Math.cos(this.w) * neu;
    const ueber = this.y - hoehe(this.x, this.z), anfang = u.zeit < 1.3;
    let steigen = !u.rest ? -5 : bremse ? -9 : gas || anfang ? 8 : -2.5;
    // Zielhilfe: Liegt ein Ring voraus, hält das Auto von selbst auf dessen Höhe zu
    if (this.zielhoehe !== null && u.rest && !bremse) steigen = klemm((this.zielhoehe - this.y) * 1.5, -8, 12);
    if (ueber > FLUG.hoechstens) steigen = Math.min(steigen, -1);
    this.vy += (steigen - this.vy) * (1 - Math.exp(-3 * dt));
    this.rutscht = 0; this.quer = 0; this.laengs = 0; this.neben = false; this.amBoden = false; this.luftzeit += dt;
    this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    this.#anstossen();
    const h = hoehe(this.x, this.z);
    if (this.y <= h) {
      this.y = h; this.vy = 0; this.amBoden = true; this.flug = null;
      this.ereignisse.push({ art: 'landung', wucht: 4, luftzeit: this.luftzeit, geflogen: true, ringe: u.ringe }); this.luftzeit = 0;
    }
    this.#wasser(dt);
  }

  /** Beginnt den Looping, wenn das Auto die Mitte auf der Einfahrtsspur mit etwas Tempo überquert. */
  #einfahrt(x0, z0) {
    const s = Math.sin(LOOPING.w), c = Math.cos(LOOPING.w), dx = this.x - LOOPING.x, dz = this.z - LOOPING.z;
    if (Math.abs(dx) > 9 || Math.abs(dz) > 9) return false;
    const nachher = dx * s + dz * c, vorher = (x0 - LOOPING.x) * s + (z0 - LOOPING.z) * c;
    if (vorher * nachher > 0) return false;
    const richtung = nachher > vorher ? 1 : -1, q = dx * c - dz * s, daneben = q - loopingSpur(0, richtung);
    const v = (this.vx * s + this.vz * c) * richtung, blick = Math.cos(this.w - LOOPING.w) * richtung;
    if (Math.abs(daneben) > LOOPING.breite / 2 || v < 4 || blick < 0.8) return false;
    this.looping = { richtung, runde: 0, v, daneben };
    this.w = LOOPING.w + (richtung > 0 ? 0 : Math.PI);
    this.lenk = 0; this.rutscht = 0;
    this.#imLooping(0, 0, 0);
    return true;
  }
  #imLooping(dt, gas, bremse) {
    const l = this.looping, { r } = LOOPING, a = this.werte;
    l.v += (-G_LOOPING * Math.sin(l.runde) + gas * a.kraft * 0.25 * Math.max(0, 1 - Math.max(0, l.v) / a.tempo) + (this.boost > 0 ? 10 : 0) - bremse * 8 * Math.sign(l.v)) * dt;
    l.runde += l.v / r * dt;
    l.daneben *= Math.exp(-3 * dt);
    const s = Math.sin(LOOPING.w), c = Math.cos(LOOPING.w), vor = r * Math.sin(l.runde) * l.richtung;
    const q = loopingSpur(klemm(l.runde, 0, 2 * Math.PI), l.richtung) + l.daneben;
    this.x = LOOPING.x + s * vor + c * q; this.z = LOOPING.z + c * vor - s * q;
    this.y = LOOPING.y + r * (1 - Math.cos(l.runde));
    const raus = (v, hoch) => { this.vx = Math.sin(this.w) * v; this.vz = Math.cos(this.w) * v; this.vy = hoch; this.looping = null; this.luftzeit = 0; };
    if (l.runde >= 2 * Math.PI) { raus(l.v, 0); this.y = hoehe(this.x, this.z); this.ereignisse.push({ art: 'looping' }); }
    else if (l.runde < 0) { raus(l.v, 0); this.y = hoehe(this.x, this.z); this.ereignisse.push({ art: 'zurueckgerollt' }); }
    else if (l.v * l.v / r + G_LOOPING * Math.cos(l.runde) < 0) { // zu langsam: Die Bahn hält das Auto nicht mehr
      raus(l.v * Math.cos(l.runde), l.v * Math.sin(l.runde)); this.amBoden = false; this.ereignisse.push({ art: 'abgestuerzt' });
    }
  }

  #anstossen() {
    const a = this.werte, s = Math.sin(this.w), c = Math.cos(this.w), r = a.spur + 0.15;
    for (const l of [a.radstand * 0.52, -a.radstand * 0.52]) {
      const px = this.x + s * l, pz = this.z + c * l;
      for (const h of this.hindernisse.nahe(px, pz)) {
        if (h.weg || this.y > h.oben) continue;             // weg = eingestürzt
        const b = beruehrung(h, px, pz, r);
        if (b && h.baum) {                                  // Bäume fallen um, das Auto fährt etwas langsamer weiter
          const v = Math.hypot(this.vx, this.vz);
          if (v > BAUM.ab) {
            h.weg = true; this.ereignisse.push({ art: 'baum', hindernis: h, wucht: v, dx: this.vx / v, dz: this.vz / v });
            this.vx *= BAUM.bremst; this.vz *= BAUM.bremst; continue;
          }
        }
        if (b) this.#abprallen(b, { hindernis: h, x: px - b.nx * r, y: this.y, z: pz - b.nz * r });
      }
    }
    const d = Math.hypot(this.x, this.z);
    if (d > RAND) this.#abprallen({ nx: -this.x / d, nz: -this.z / d, t: d - RAND });
  }
  /** wo = { hindernis, x, y, z } der Berührung, landet im Ereignis */
  #abprallen({ nx, nz, t }, wo) {
    this.x += nx * t; this.z += nz * t;
    const v = this.vx * nx + this.vz * nz;
    if (v < 0) {
      this.vx -= 1.35 * v * nx; this.vz -= 1.35 * v * nz;
      if (v < -3) this.ereignisse.push({ art: 'stoss', wucht: -v, nx, nz, ...wo });
    }
  }
}

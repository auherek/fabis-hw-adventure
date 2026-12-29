// Fahrphysik: bewusst einfach und gutmütig ("Spielzeug-Gefühl"), ohne Browser testbar.
import { hoehe, bodenHoehe, abstandStrasse, naechsteStelle, klemm, SEE, RAND } from './gelaende.js';

export const SCHRITT = 1 / 120;
const G = 20;                // kräftiger als echt, damit Sprünge knackig bleiben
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
  constructor(werte, hindernisse = new Hindernisse()) {
    this.werte = werte;
    this.hindernisse = hindernisse;
    this.setze(0, 0, 0);
  }
  setze(x, z, w) {
    Object.assign(this, { x, z, y: hoehe(x, z), vx: 0, vy: 0, vz: 0, w, lenk: 0, laengs: 0, quer: 0, amBoden: true, luftzeit: 0, rutscht: 0, neben: false });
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
  get tempo() { return Math.hypot(this.vx, this.vz); }

  schritt(dt, { gas = 0, bremse = 0, lenk = 0, hand = false }) {
    const a = this.werte;
    this.lenk += klemm(lenk - this.lenk, -5 * dt, 5 * dt);
    const s = Math.sin(this.w), c = Math.cos(this.w);
    // Neigung über die Länge des Autos gemessen, das glättet kleine Kanten
    const nx = (hoehe(this.x - 1.2, this.z) - hoehe(this.x + 1.2, this.z)) / 2.4;
    const nz = (hoehe(this.x, this.z - 1.2) - hoehe(this.x, this.z + 1.2)) / 2.4;
    this.neben = abstandStrasse(this.x, this.z) > 0.8;

    if (this.amBoden) {
      let vf = this.vx * s + this.vz * c, vr = -this.vx * c + this.vz * s;   // vorwärts, nach rechts
      const vorher = vf;
      const untergrund = this.neben ? a.gelaende : 1;
      const spitze = a.tempo * untergrund;
      if (gas) vf += gas * a.kraft * (0.55 + 0.45 * untergrund) * Math.max(0, 1 - Math.max(0, vf) / spitze) * (vf < 0 ? 2 : 1) * dt;
      if (bremse) vf = vf > 0.3 ? Math.max(0, vf - bremse * 24 * dt) : vf - bremse * a.kraft * 0.7 * Math.max(0, 1 + vf / 9) * dt;
      if (hand) vf -= Math.sign(vf) * Math.min(Math.abs(vf), 9 * dt);
      if (vf > spitze) vf -= (vf - spitze) * 1.5 * dt;
      // Rollwiderstand; am Hang hält er das Auto fest, solange niemand Gas gibt
      const roll = (gas || bremse ? 0.3 : 2.6) * dt;
      vf += 0.55 * G * (nx * s + nz * c) * dt * (gas || bremse || Math.abs(vf) > 2 ? 1 : 0);
      vf -= Math.sign(vf) * Math.min(Math.abs(vf), roll);

      const griff = hand ? 1.5 : a.grip * (this.neben ? 0.6 : 1);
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

    this.x += this.vx * dt; this.z += this.vz * dt;
    this.#anstossen();

    // Höhe: frei fallen, bis der Boden im Weg ist. Kuppen und Rampen ergeben so von selbst Sprünge.
    this.vy -= G * dt;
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
    if (!this.amBoden) this.luftzeit += dt;

    if (this.y < SEE.y - 0.9 && bodenHoehe(this.x, this.z) < SEE.y - 0.9 && Math.hypot(this.x - SEE.x, this.z - SEE.z) < SEE.r + 25) {
      this.zurueckAufStrasse();
      this.ereignisse.push({ art: 'wasser' });
    }
  }

  #anstossen() {
    const a = this.werte, s = Math.sin(this.w), c = Math.cos(this.w), r = a.spur + 0.15;
    for (const l of [a.radstand * 0.52, -a.radstand * 0.52]) {
      const px = this.x + s * l, pz = this.z + c * l;
      for (const h of this.hindernisse.nahe(px, pz)) {
        if (this.y > h.oben) continue;
        const b = beruehrung(h, px, pz, r);
        if (b) this.#abprallen(b);
      }
    }
    const d = Math.hypot(this.x, this.z);
    if (d > RAND) this.#abprallen({ nx: -this.x / d, nz: -this.z / d, t: d - RAND });
  }
  #abprallen({ nx, nz, t }) {
    this.x += nx * t; this.z += nz * t;
    const v = this.vx * nx + this.vz * nz;
    if (v < 0) {
      this.vx -= 1.35 * v * nx; this.vz -= 1.35 * v * nz;
      if (v < -3) this.ereignisse.push({ art: 'stoss', wucht: -v });
    }
  }
}

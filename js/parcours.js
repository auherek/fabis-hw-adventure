// Was auf der Strecke steht: Feuerreifen, Kartons, Fässer, Kegel, Pfeilflächen, Abrissbirnen, Drehkreuze, Trampoline.
// Reine Rechnung, ohne Browser testbar.
import { RAMPEN, STRASSEN, LOOPING, hoehe, klemm } from './gelaende.js';

import { stafetten, STAMPFER } from './stafette.js';

export const REIFEN = { r: 4.6, hoch: 4.3, sterne: 3, pause: 3 };
/** ab = m/s, ab denen etwas wegfliegt; bremst = Tempo danach; liegt = Sekunden, bis die Teile verschwinden; neu = bis sie wieder stehen */
export const KARTON = { gross: 1.3, ab: 3, bremst: 0.93, liegt: 6, neu: 25, abstand: 45 };
/** Teile zum Umfahren: Breite und Höhe in Metern */
export const TEILE = { karton: { b: 1.3, h: 1.3 }, fass: { b: 1.15, h: 1.5 }, kegel: { b: 0.8, h: 1.05 } };
/** Pfeilfläche: mit den Pfeilen gibt es Schwung, dagegen bremst sie bis auf das Tempo langsam ab. */
export const PFEIL = { breite: 4, lang: 9, schub: 6, dauer: 1.3, bremst: 42, langsam: 5 };
/** stoss, hoch = Tempo zur Seite und nach oben beim Treffer; rollen = Überschläge */
export const PENDEL = { lang: 9, r: 1.6, tief: 1.9, weit: 0.75, takt: 1.5, stoss: 22, hoch: 14, rollen: 2 };
/** takt = Ruhetempo, schnell = höchstens, wenn ein Auto den Arm anschiebt (rad/s) */
export const DREHKREUZ = { takt: 0.95, schnell: 9, nabe: 0.7, arme: 3, hoch: 1.6, stoss: 9, wurf: 6 };
export const TRAMPOLIN = { r: 2.5, hoch: 14.5 };

// Quer über die Straße: [Straße, Stelle, Lage quer, breit, hoch]
const KARTONS = [[1, 214, 0, 5, 3], [2, 50, 0, 4, 3], [0, 700, -2, 5, 3], [0, 400, 2, 5, 3], [6, 66, 0, 5, 3], [0, 960, 0, 6, 2], [5, 64, 1, 5, 2], [7, 36, 0, 4, 3],
  [8, 44, -2, 5, 3], [8, 1160, 2, 5, 3], [12, 60, 0, 5, 3], [13, 78, 0, 5, 3], [10, 78, 0, 5, 2]];
const FAESSER = [[8, 480, -2, 4, 3], [8, 1120, 2, 4, 3], [9, 150, 0, 5, 3], [9, 205, -1, 4, 3], [11, 24, 0, 4, 3], [2, 112, 0, 4, 3], [8, 830, 0, 6, 2]];
// Slalom: [Straße, erste Stelle, Anzahl]
const SLALOM = [[0, 226, 6], [8, 170, 9], [8, 868, 9], [5, 22, 6], [1, 40, 6]];
const PENDELN = [[8, 78], [8, 720], [9, 232], [0, 460]];
const DREHKREUZE = [[8, 256], [8, 940], [0, 52], [13, 48], [2, 14]];
const TRAMPOLINE = [[8, 395, -2.7], [8, 815, 2.7], [0, 350, -2.7], [2, 28, 0], [6, 34, -2], [11, 56, 0], [8, 1420, -2.7]];
const FELD_TAKT = 52;                     // Straßenstellen zwischen zwei Pfeilflächen

const stelle = (s, i, q = 0) => { const p = STRASSEN[s].stellen[i]; return { x: p.x + p.dz * q, z: p.z - p.dx * q, w: Math.atan2(p.dx, p.dz) }; };

export class Parcours {
  constructor(schwerkraft = 1) {
    this.schwer = 20 * schwerkraft; this.sprung = TRAMPOLIN.hoch * Math.sqrt(Math.max(0.6, schwerkraft)); this.durch = 0; this.zeit = 0;
    this.reifen = RAMPEN.map(p => {
      const l = p.auf + 8, s = Math.sin(p.w), c = Math.cos(p.w), x = p.x + s * l, z = p.z + c * l;
      return { x, z, y: hoehe(x, z) + REIFEN.hoch, w: p.w, vorher: null, pause: 0 };
    });
    this.waende = [];
    // Unter jedem Sprung zwei Reihen: Wer zu langsam ist, kracht hinein
    for (const p of RAMPEN) for (const l of [p.auf + p.ab + 3, p.auf + p.ab + 6]) this.#wand('karton', { x: p.x + Math.sin(p.w) * l, z: p.z + Math.cos(p.w) * l, w: p.w }, Math.floor(p.breite / KARTON.gross), 1);
    for (const [s, i, q, breit, hoch] of FAESSER) this.#wand('fass', stelle(s, i, q), breit, hoch);
    for (const [s, i, n] of SLALOM) for (let k = 0; k < n; k++) this.#wand('kegel', stelle(s, i + k * 6, (k % 2 ? 1 : -1) * STRASSEN[s].breite * 0.13), 1, 1);
    for (const [s, i, q, breit, hoch] of KARTONS) this.#wand('karton', stelle(s, i, q), breit, hoch);
    this.pendel = PENDELN.map(([s, i], k) => { const o = stelle(s, i); return { ...o, y: hoehe(o.x, o.z), halb: STRASSEN[s].breite / 2 + 2.6, phase: k * 1.7, pause: 0 }; });
    this.stafetten = stafetten(PENDEL.takt); for (const S of this.stafetten) if (S.art === 'pendel') this.pendel.push(...S.tore);
    this.stampfer = this.stafetten.filter(S => S.art === 'stampfer').flatMap(S => S.tore);
    this.kreuze = DREHKREUZE.map(([s, i], k) => { const o = stelle(s, i); return { ...o, y: hoehe(o.x, o.z), r: STRASSEN[s].breite / 2 - 0.4, dreh: k, richtung: k % 2 ? 1 : -1, tempo: 0, pause: 0 }; });
    this.trampoline = TRAMPOLINE.map(([s, i, q]) => { const o = stelle(s, i, q); return { ...o, y: hoehe(o.x, o.z), seit: 9 }; });
    this.felder = this.#pfeilflaechen();
    for (const p of this.pendel) this.#schwinge(p);
  }
  #wand(art, { x, z, w }, breit, hoch) {
    const { b, h: H } = TEILE[art], kartons = [], quer = [Math.cos(w), -Math.sin(w)], y = hoehe(x, z);
    for (let k = 0; k < hoch; k++) { const n = art === 'fass' ? breit - k : breit;           // Fässer stehen als Pyramide
      for (let i = 0; i < n; i++) {
        const q = (i - (n - 1) / 2) * b * 1.02, a = x + quer[0] * q, c = z + quer[1] * q;
        kartons.push({ ort: [a, hoehe(a, c) + H * (k + 0.5), c, w + ((i * 7 + k * 5) % 3 - 1) * 0.06] });
      } }
    const h = { x, z, w, hx: breit * b / 2, hz: b / 2, oben: y + hoch * H, karton: true };
    const W = { art, x, y, z, w, kartons, hindernis: h, zeit: -1 }; this.#aufstellen(W); this.waende.push(W);
  }
  /** Pfeilflächen auf freien Stücken aller Straßen: auf der eigenen Spur mit, auf der Gegenspur gegen die Fahrtrichtung. */
  #pfeilflaechen() {
    const l = [], dinge = [...this.waende, ...this.pendel, ...this.stampfer, ...this.kreuze, ...this.trampoline];
    STRASSEN.forEach((s, nr) => {
      const frei = i => {
        const p = s.stellen[i], weit = (o, r) => Math.hypot(o.x - p.x, o.z - p.z) > r;
        return weit(LOOPING, 60) && weit({ x: -24, z: 0 }, 30) && this.stafetten.every(S => [S.tore[0], S.tore.at(-1)].every(t => weit(t, 60))) && dinge.every(d => weit(d, 13)) && RAMPEN.every(d => weit({ x: d.x + Math.sin(d.w) * 14, z: d.z + Math.cos(d.w) * 14 }, 50))
          && STRASSEN.every((o, k) => k === nr || o.stellen.every((q, j) => j % 2 || weit(q, (s.breite + o.breite) / 2 + 5)));
      };
      let k = 0;
      for (let i = 24; i < s.stellen.length - 12; i += FELD_TAKT) {
        const j = [0, 5, -5, 10, -10, 15, -15].map(d => i + d).find(j => s.stellen[j + 8] && j > 8 && frei(j)); if (j === undefined) continue;
        const dazu = (q, richtung) => { const o = stelle(nr, j, q); l.push({ x: o.x, z: o.z, y: hoehe(o.x, o.z), w: o.w + (richtung > 0 ? 0 : Math.PI), drauf: 0 }); };
        if (s.art === 'erde') dazu(0, k % 2 ? -1 : 1); else { const q = s.breite / 4; if (k % 3 !== 1) dazu(-q, 1); if (k % 3 !== 0) dazu(q, -1); }
        k++;
      }
    });
    return l;
  }
  /** Alles, woran ein Auto anstößt. */
  hindernisse() {
    return [...this.waende.map(w => w.hindernis),
      ...[...this.pendel, ...this.stampfer].flatMap(p => [-1, 1].map(s => ({ x: p.x + Math.cos(p.w) * p.halb * s, z: p.z - Math.sin(p.w) * p.halb * s, r: 0.35, oben: p.y + 11, pfosten: true })))];
  }
  /** Kreise, die für Häuser, Pflanzen und Laternen gesperrt sind. */
  belegt() { return [...[...this.pendel, ...this.stampfer].map(p => ({ x: p.x, z: p.z, r: p.halb + 2 })), ...this.kreuze.map(k => ({ x: k.x, z: k.z, r: k.r + 1.5 }))]; }
  #aufstellen(W) { for (const k of W.kartons) { [k.x, k.y, k.z, k.w] = k.ort; Object.assign(k, { nick: 0, vx: 0, vy: 0, vz: 0, dreh: 0, gross: 1 }); } W.zeit = -1; W.hindernis.weg = false; W.neu = true; }
  /** Teile fliegen auseinander; e = Ereignis kartons aus fahren.js. */
  sprenge(e, zufall = Math.random) {
    const W = this.waende.find(w => w.hindernis === e.hindernis); if (!W || W.zeit >= 0) return null;
    W.zeit = 0; const v = Math.max(5, e.wucht);
    for (const k of W.kartons) {
      const weg = (k.x - e.x) * e.dz - (k.z - e.z) * e.dx, t = v * (0.45 + zufall() * 0.7), q = weg * 1.6 + (zufall() - 0.5) * 4;
      Object.assign(k, { vx: e.dx * t + e.dz * q, vz: e.dz * t - e.dx * q, vy: 3 + zufall() * 6, dreh: (zufall() - 0.5) * 14 });
    }
    return W;
  }
  /** Kugel der Abrissbirne: Ort und Tempo quer zur Straße. */
  #schwinge(p) {
    const phase = this.zeit * PENDEL.takt + p.phase, a = p.winkel = PENDEL.weit * Math.sin(phase), q = Math.sin(a) * PENDEL.lang;
    p.kx = p.x + Math.cos(p.w) * q; p.kz = p.z - Math.sin(p.w) * q; p.ky = p.y + PENDEL.tief + PENDEL.lang * (1 - Math.cos(a));
    p.frei = Math.abs(q) > 3.2; p.v = Math.cos(a) * PENDEL.lang * PENDEL.weit * PENDEL.takt * Math.cos(phase);
  }
  /** Einmal je Bild; schiebt, bremst und beschleunigt das Auto und liefert die Ereignisse. */
  schritt(dt, f) {
    const ereignisse = []; this.zeit += dt;
    for (const r of this.reifen) {
      r.pause = Math.max(0, r.pause - dt);
      const s = Math.sin(r.w), c = Math.cos(r.w), dx = f.x - r.x, dz = f.z - r.z, l = dx * s + dz * c, vorher = r.vorher; r.vorher = l;
      if (vorher === null || vorher * l > 0 || Math.abs(l - vorher) > 8 || r.pause) continue;
      if (Math.hypot(dx * c - dz * s, f.y + 0.7 - r.y) < REIFEN.r && f.y > r.y - REIFEN.hoch + 0.6) { r.pause = REIFEN.pause; this.durch++; ereignisse.push({ art: 'reifen', reifen: r }); }
    }
    this.#teile(dt, f);
    for (const S of this.stafetten) ereignisse.push(...S.schritt(dt, this.zeit, f));
    for (const p of this.pendel) { p.pause = Math.max(0, p.pause - dt); this.#schwinge(p); }
    for (const k of this.kreuze) { k.pause = Math.max(0, k.pause - dt); k.tempo += (DREHKREUZ.takt * k.richtung - k.tempo) * (1 - Math.exp(-dt * 0.8)); k.dreh += k.tempo * dt; }
    for (const t of this.trampoline) t.seit += dt;
    if (f.looping || f.bahn) return ereignisse;
    this.#aufPfeilen(dt, f, ereignisse);
    if (f.amBoden) for (const t of this.trampoline) if (Math.hypot(t.x - f.x, t.z - f.z) < TRAMPOLIN.r && Math.abs(f.y - t.y) < 1.5) {
      f.vy = this.sprung; f.y += 0.3; f.amBoden = false; f.vonRampe = false; t.seit = 0; ereignisse.push({ art: 'trampolin' }); break;
    }
    if (['geist', 'riese'].includes(f.kraft?.art)) return ereignisse;            // die einen sind Luft, die anderen zu groß
    for (const p of this.pendel) {
      const dx = f.x - p.kx, dy = f.y + 0.7 - p.ky, dz = f.z - p.kz, d = Math.hypot(dx, dy, dz), t = PENDEL.r + 1.1 - d; if (t <= 0) continue;
      const l = Math.hypot(dx, dz) || 1, nx = dx / l, nz = dz / l; f.x += nx * t; f.z += nz * t; if (p.pause) continue;
      p.pause = 1.5; const tipp = p.stafette?.treffer(p, f);
      // Weg von der Kugel; wer sie genau von vorn trifft, fliegt in Schwungrichtung
      const cx = Math.cos(p.w), cz = -Math.sin(p.w), neben = nx * cx + nz * cz, seite = Math.sign(Math.abs(neben) > 0.4 ? neben : p.v) || 1;
      this.#schleudre(f, cx * seite * PENDEL.stoss + nx * 4, cz * seite * PENDEL.stoss + nz * 4, PENDEL.hoch, PENDEL.rollen, 0.45); ereignisse.push({ art: 'pendel', tipp, soll: p.stafette?.soll });
    }
    for (const S of this.stafetten) {
      const t = S.trifft(f); if (!t) continue;
      for (const n of S.tore) n.pause = Math.max(n.pause, n === t ? 2 : 0);
      const tipp = S.treffer(t, f); f.vx *= 0.3; f.vz *= 0.3; f.boost = 0; f.platt = STAMPFER.platt; ereignisse.push({ art: 'platt', tipp, soll: S.soll });
    }
    for (const k of this.kreuze) this.#amDrehkreuz(k, f, ereignisse);
    return ereignisse;
  }
  /** Wirft das Auto im hohen Bogen weg; es überschlägt sich dabei (nur im Bild). anteil = was vom eigenen Tempo bleibt. */
  #schleudre(f, vx, vz, hoch, rollen, anteil) {
    const vy = hoch * Math.sqrt(this.schwer / 20), links = vx * Math.cos(f.w) - vz * Math.sin(f.w);
    f.vx = f.vx * anteil + vx; f.vz = f.vz * anteil + vz; f.vy = vy; f.y += 0.3; f.amBoden = false; f.vonRampe = false; f.boost = 0;
    f.wirbel = { zeit: 0, dauer: 2 * vy / this.schwer, um: -Math.sign(links || 1) * rollen };
  }
  /** Wie eine Drehtür: Wer hineinfährt, drückt den Arm vor sich her und behält sein Tempo. Wer herumsteht, wird weggefegt. */
  #amDrehkreuz(k, f, ereignisse) {
    let dx = f.x - k.x, dz = f.z - k.z, d = Math.hypot(dx, dz); if (d > k.r + 0.9 || Math.abs(f.y - k.y) > DREHKREUZ.hoch) return;
    if (d < 0.1) { dx = Math.cos(f.w) * 0.1; dz = -Math.sin(f.w) * 0.1; d = 0.1; }
    // Die Nabe lenkt um sich herum, statt aufzuhalten
    const nabe = DREHKREUZ.nabe + 1.2, v = Math.hypot(f.vx, f.vz);
    if (d < nabe) { // seitlich herumrutschen, Tempo und Richtung bleiben
      const vx = v > 1 ? f.vx / v : Math.sin(f.w), vz = v > 1 ? f.vz / v : Math.cos(f.w), vor = dx * vx + dz * vz, quer = dx * vz - dz * vx, neu = Math.sqrt(nabe * nabe - vor * vor) * (Math.sign(quer) || 1);
      dx = vx * vor + vz * neu; dz = vz * vor - vx * neu; f.x = k.x + dx; f.z = k.z + dz; d = nabe;
    }
    const takt = 2 * Math.PI / DREHKREUZ.arme, um = Math.atan2(dx, dz) - k.dreh, ab = um - Math.round(um / takt) * takt;          // Winkel zum nächsten Arm
    const tief = 1.25 - Math.abs(Math.sin(ab)) * d; if (tief <= 0) return;
    const seite = Math.sign(ab) || k.richtung, tx = dz / d, tz = -dx / d, eigen = (f.vx * tx + f.vz * tz) / d;                      // eigenes Tempo rund um die Nabe
    if (v > 5) {            // der Arm gibt nach, egal von welcher Seite
      k.tempo = klemm(eigen * 1.15, -DREHKREUZ.schnell, DREHKREUZ.schnell); k.dreh -= seite * tief / d; f.vx *= 0.985; f.vz *= 0.985;
      if (!k.pause) ereignisse.push({ art: 'drehtuer' }); k.pause = 0.8;
    } else if (!k.pause && k.tempo * seite > 0) {
      k.pause = 0.8; const w = DREHKREUZ.stoss + Math.abs(k.tempo) * d; this.#schleudre(f, tx * seite * w + dx / d * 4, tz * seite * w + dz / d * 4, DREHKREUZ.wurf, 1, 0.6); ereignisse.push({ art: 'drehkreuz' });
    }
  }
  #aufPfeilen(dt, f, ereignisse) {
    for (const p of this.felder) {
      p.drauf = Math.max(0, p.drauf - dt);
      const dx = f.x - p.x, dz = f.z - p.z; if (Math.abs(dx) > PFEIL.lang || Math.abs(dz) > PFEIL.lang) continue;
      const s = Math.sin(p.w), c = Math.cos(p.w);
      if (!f.amBoden || Math.abs(dx * s + dz * c) > PFEIL.lang / 2 || Math.abs(dx * c - dz * s) > PFEIL.breite / 2 + 0.3 || Math.abs(f.y - p.y) > 2) continue;
      const v = Math.hypot(f.vx, f.vz), mit = v > 1 ? (f.vx * s + f.vz * c) / v : Math.cos(f.w - p.w);
      if (mit > 0.35) {
        if (!p.drauf) { f.vx += s * PFEIL.schub; f.vz += c * PFEIL.schub; f.boost = Math.max(f.boost, PFEIL.dauer); ereignisse.push({ art: 'schub' }); }
        p.drauf = 0.7;
      } else if (mit < -0.35 && v > 1) {
        f.boost = 0; const neu = Math.min(v, Math.max(PFEIL.langsam, v - PFEIL.bremst * dt)) / v; f.vx *= neu; f.vz *= neu;
        if (!p.drauf && v > PFEIL.langsam + 2) ereignisse.push({ art: 'bremsfeld' });
        p.drauf = 0.7;
      }
    }
  }
  #teile(dt, f) {
    for (const W of this.waende) {
      if (W.zeit < 0) continue;
      W.zeit += dt; W.neu = true; const halb = TEILE[W.art].h / 2;
      for (const k of W.kartons) {
        k.gross = klemm(KARTON.liegt + 1 - W.zeit, 0, 1); if (!k.gross) continue;
        k.vy -= this.schwer * dt; k.x += k.vx * dt; k.y += k.vy * dt; k.z += k.vz * dt; k.w += k.dreh * 0.5 * dt; k.nick += k.dreh * dt;
        const liegt = Math.abs(Math.sin(k.nick)), h = hoehe(k.x, k.z) + halb + (TEILE[W.art].b / 2 - halb) * liegt;
        if (k.y < h) { k.y = h; k.vy = k.vy < -2 ? -k.vy * 0.35 : 0; const r = Math.exp(-dt * 9) * (k.vy ? 0.75 : 1); k.vx *= r; k.vz *= r; k.dreh *= r; if (!k.vy) k.nick += (Math.round(k.nick / (Math.PI / 2)) * Math.PI / 2 - k.nick) * (1 - Math.exp(-dt * 10)); }
      }
      if (W.zeit > KARTON.neu && Math.hypot(W.x - f.x, W.z - f.z) > KARTON.abstand) this.#aufstellen(W);
    }
  }
}

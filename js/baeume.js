// Umfahrbare Bäume: kippen in Fahrtrichtung um, bleiben liegen und wachsen nach. Ohne Browser testbar.
import { bodenHoehe } from './gelaende.js';

/** Formen aus formen.js, die umfallen, mit ihrer Höhe in Metern. */
export const FAELLT = { tanne: 7, schneetanne: 7, laub: 6, palme: 5.5, kahlbaum: 5, kaktus: 3.6, lutscher: 5.3, zuckerstange: 4.3, buntstift: 6, spielkegel: 3 };
export const BAUM = { ab: 3, bremst: 0.82, liegt: 45, abstand: 40, waechst: 1.5 };

export class Baeume {
  constructor() { this.aktiv = []; this.gefaellt = 0; }
  /** Ereignis „baum“ aus fahren.js: Der Baum fällt in Richtung (dx, dz), je schneller das Auto, desto flotter. */
  faelle({ hindernis, dx, dz, wucht }) {
    const b = hindernis.baum, l = b.hoch * b.s, y = bodenHoehe(b.x, b.z);
    // liegt auf dem Hang auf, in den er fällt
    const ende = Math.PI / 2 - 0.04 - Math.atan2(bodenHoehe(b.x + dx * l, b.z + dz * l) - y, l);
    Object.assign(b, { hindernis, dx, dz, kipp: 0.03, dreh: 0.5 + Math.min(1.6, wucht * 0.06), ende, zeit: 0, gross: 1, neu: true });
    this.aktiv.push(b); this.gefaellt++;
    return b;
  }
  /** Bewegt alle fallenden und nachwachsenden Bäume; neu = muss neu gezeichnet werden. Liefert die gerade aufgeschlagenen. */
  schritt(dt, f) {
    const auf = [];
    for (const b of this.aktiv) {
      if (b.fertig) continue;
      if (b.zeit === 0) {                                   // fällt
        b.dreh += 3.4 * Math.sin(b.kipp) * dt; b.kipp += b.dreh * dt; b.neu = true;
        if (b.kipp >= b.ende) {
          b.kipp = b.ende;
          if (b.dreh > 0.7) { if (!b.auf) { b.auf = true; auf.push(b); } b.dreh *= -0.22; } else b.zeit = 1e-6;
        }
      } else if (b.gross === 1 && b.zeit < BAUM.liegt) b.zeit += dt;
      else if (b.gross < 1 || Math.hypot(b.x - f.x, b.z - f.z) > BAUM.abstand) {   // wächst nach
        if (b.gross === 1) { b.gross = 0.01; b.kipp = 0; }
        b.gross = Math.min(1, b.gross + dt / BAUM.waechst); b.neu = true;
        if (b.gross === 1) { b.fertig = true; b.auf = false; b.hindernis.weg = false; }
      }
    }
    return auf;
  }
  /** Nach dem Zeichnen: fertig nachgewachsene Bäume vergessen. */
  aufraeumen() { this.aktiv = this.aktiv.filter(b => { b.neu = false; const f = b.fertig; b.fertig = false; return !f; }); }
}

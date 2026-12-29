// Luftblasen auf dem Grund des Sees. Der Luftvorrat selbst steckt im Fahrzeug (tauch), wie beim Flug. Ohne Browser testbar.
import { SEE, bodenHoehe } from './gelaende.js';
import { LUFT } from './fahren.js';

export class Unterwasser {
  constructor() {
    this.blasen = Array.from({ length: 7 }, (_, i) => {
      const a = i * 1.047 + 0.5, r = i < 6 ? SEE.r * 0.42 : 0, x = SEE.x + Math.sin(a) * r, z = SEE.z + Math.cos(a) * r;
      return { x, z, y: bodenHoehe(x, z) + 1.2, weg: false };
    });
  }
  /** Einmal je Bild. Jede Blase gibt es nur einmal je Tauchgang, damit die Luft begrenzt bleibt. */
  schritt(f) {
    if (!f.tauch) { for (const b of this.blasen) b.weg = false; return []; }
    const da = this.blasen.filter(b => !b.weg && Math.hypot(b.x - f.x, b.z - f.z) < 2.8 && Math.abs(b.y - 0.8 - f.y) < 2.4);
    for (const b of da) { b.weg = true; f.tauch.luft = Math.min(LUFT.dauer, f.tauch.luft + LUFT.blase); if (f.tauch.luft > LUFT.knapp) f.tauch.gewarnt = false; }
    return da.map(ding => ({ art: 'blase', ding }));
  }
}

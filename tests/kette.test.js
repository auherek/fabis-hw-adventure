// Geheime Kettenreaktionen: Lage, Ablauf, Finale.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../js/gelaende.js';
import { Fahrzeug, Hindernisse, SCHRITT } from '../js/fahren.js';
import { AUTOS } from '../js/autos.js';
import { THEMEN } from '../js/themen.js';
import { ketten, KETTE, FINALE } from '../js/kette.js';
import { Gewoelbe } from '../js/gewoelbe.js';
import { Parcours } from '../js/parcours.js';
import { Bahn } from '../js/bahn.js';

after(() => g.praege());
const lauf = (f, k, sek, e = {}) => { const l = []; for (let t = 0; t < sek; t += 1 / 60) { f.schritt(SCHRITT, e); f.schritt(SCHRITT, e); l.push(...k.schritt(1 / 60, f)); } return l; };
const neu = (k, auto = AUTOS[0], umwelt) => { const h = new Hindernisse(); k.pfosten().forEach(p => h.dazu(p)); return new Fahrzeug(auto.werte, h, umwelt); };

test('Die geheimen Plätze liegen abseits und in jeder Welt eben', () => {
  for (const T of THEMEN) {
    g.praege(T.relief); const G = new Gewoelbe(), P = new Parcours(), bahn = T.bahn && new Bahn();
    for (const k of ketten()) {
      for (let a = 0; a < 6.3; a += 0.3) for (const r of [6, 12, 18]) { const x = k.x + Math.sin(a) * r, z = k.z + Math.cos(a) * r; assert.ok(g.abstandStrasse(x, z) > 3 && !G.ort(x, z), `${T.name} ${k.finale}: Straße oder Tunnel im Weg`); assert.ok(Math.abs(g.bodenHoehe(x, z) - k.y) < 3.6, `${T.name} ${k.finale}: ${(g.bodenHoehe(x, z) - k.y).toFixed(1)} m uneben`); }
      for (const h of P.hindernisse()) assert.ok(Math.hypot(h.x - k.x, h.z - k.z) > k.r + 4);
      if (bahn) for (const { p } of bahn.lagen) assert.ok(Math.hypot(p[0] - k.x, p[2] - k.z) > k.r + 4);
      for (const s of k.steine) assert.ok(Math.hypot(s.x - k.x, s.z - k.z) > KETTE.platte + 1.5);
      for (const p of k.bahn) assert.ok(p.y > g.bodenHoehe(p.x, p.z) + 0.5);
    }
  }
});
test('Kettenreaktion läuft mit jedem Auto durch alle Teile bis zum Finale', () => {
  g.praege();
  for (const auto of AUTOS) for (const k of ketten()) {
    // durch die freie Lücke vorn rechts anfahren
    const a = k.w - 0.7, f = neu(k, auto); f.setze(k.x + Math.sin(a) * 24, k.z + Math.cos(a) * 24, a + Math.PI);
    let l = []; for (let t = 0; t < 12 && !l.length; t += 0.1) l = lauf(f, k, 0.1, { gas: f.tempo < 8 ? 1 : 0 }); assert.equal(l[0]?.art, 'kettenstart', `${auto.name}: Platte nicht erreicht`); assert.equal(f.halt, k);
    l = lauf(f, k, k.zeiten.finale - 0.25, { gas: 1 }); assert.equal(l.filter(e => e.art === 'klack').length, KETTE.steine); assert.deepEqual(l.filter(e => e.art !== 'klack').map(e => e.art), ['kugel', 'wippe', 'glocke', 'lift']);
    assert.ok(f.y > k.y + KETTE.hoch * 0.9 && k.steine.every((_, i) => k.neigung(i) > 1));
    l = lauf(f, k, k.finale === 'katapult' ? 0.4 : KETTE.sinkt + 0.6); const e = l.find(e => e.art === 'finale'); assert.ok(e.drauf && FINALE[e.finale]);
    if (k.finale === 'katapult') { let hoch = 0; for (let t = 0; t < 6 && !f.amBoden; t += 0.05) { lauf(f, k, 0.05); hoch = Math.max(hoch, f.y - k.y); } assert.ok(f.amBoden && hoch > 14 && Math.hypot(f.x - k.x, f.z - k.z) > 60, `${auto.name}: ${hoch.toFixed()} m hoch`); }
    assert.equal(f.halt, null); const x = f.x, z = f.z; lauf(f, k, 3, { gas: 1 }); assert.ok(Math.hypot(f.x - x, f.z - z) > 5, `${auto.name} fährt danach nicht weiter`);
  }
});
test('Ein umgefahrener Stein stößt die Reihe von dort an, danach baut sich alles wieder auf', () => {
  g.praege(); const k = ketten()[1], f = neu(k), s = k.steine[10]; f.setze(s.x, s.z, 0); let l = lauf(f, k, 0.05); assert.equal(l[0].art, 'dominostart'); assert.equal(f.halt, null);
  f.setze(k.x + 100, k.z, 0); l = lauf(f, k, 12); assert.ok(k.neigung(5) === 0 && k.neigung(15) > 1); assert.equal(l.filter(e => e.art === 'kugel').length, 1); assert.equal(l.find(e => e.art === 'finale').drauf, false);
  lauf(f, k, KETTE.ruhe + 5); assert.ok(k.zeit < 0 && k.neigung(15) === 0);
});
test('Zurücksetzen holt das Auto aus der Maschine', () => { const k = ketten()[0], f = neu(k); f.setze(k.x, k.z, 0); lauf(f, k, 1); assert.ok(f.halt); f.zurueckAufStrasse(); lauf(f, k, 12); assert.ok(!f.halt && f.amBoden); });

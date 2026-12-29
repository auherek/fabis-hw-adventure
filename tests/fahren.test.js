import test from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../js/gelaende.js';
import { Fahrzeug, Hindernisse, SCHRITT } from '../js/fahren.js';
import { AUTOS } from '../js/autos.js';

const fahre = (f, sek, eingabe) => { for (let i = 0; i < sek / SCHRITT; i++) f.schritt(SCHRITT, typeof eingabe === 'function' ? eingabe(f) : eingabe); };
const auf = (werte, i = 0) => {
  const f = new Fahrzeug(werte), q = g.STRASSEN[0].stellen[i];
  f.setze(q.x, q.z, Math.atan2(q.dx, q.dz));
  return f;
};

test('Straßen sind nirgends steiler als 20 %', () => {
  for (const s of g.STRASSEN) for (let i = 1; i < s.stellen.length; i++) {
    const a = s.stellen[i - 1], b = s.stellen[i];
    const st = Math.abs(g.bodenHoehe(b.x, b.z) - g.bodenHoehe(a.x, a.z)) / Math.hypot(b.x - a.x, b.z - a.z);
    assert.ok(st < 0.2, `${s.name} bei ${a.s.toFixed(0)} m: ${st.toFixed(2)}`);
  }
});
test('Straßen liegen über dem Wasser und innerhalb der Welt', () => {
  for (const s of g.STRASSEN) for (const q of s.stellen) {
    assert.ok(Math.hypot(q.x - g.SEE.x, q.z - g.SEE.z) > g.SEE.r + 15);
    assert.ok(Math.hypot(q.x, q.z) < g.RAND - 20);
  }
});
test('Rechts lenken dreht nach rechts', () => {
  const f = auf(AUTOS[0].werte), w = f.w;
  fahre(f, 1, { gas: 1, lenk: 1 });
  assert.ok(f.w < w - 0.2);
});
test('Bremsen hält an, danach geht es rückwärts', () => {
  const f = auf(AUTOS[0].werte);
  fahre(f, 2, { gas: 1 }); assert.ok(f.tempo > 10);
  fahre(f, 4, { bremse: 1 });
  assert.ok(f.vx * Math.sin(f.w) + f.vz * Math.cos(f.w) < -2);
});
test('Ohne Eingabe bleibt ein Auto stehen', () => {
  const f = auf(AUTOS[0].werte, 100), { x, z } = f;
  fahre(f, 5, {});
  assert.ok(Math.hypot(f.x - x, f.z - z) < 0.5);
});
test('Hindernisse lassen niemanden durch', () => {
  const h = new Hindernisse(), f = new Fahrzeug(AUTOS[0].werte, h);
  h.dazu({ x: 0, z: 30, w: 0.4, hx: 5, hz: 4, oben: 99 });
  f.setze(0, 0, 0);
  let drin = false;
  fahre(f, 4, () => { drin ||= Math.hypot(f.x, f.z - 30) < 4; return { gas: 1 }; });
  assert.ok(!drin);
  assert.ok(f.ereignisse.some(e => e.art === 'stoss'));
});
test('Im See geht es zurück auf die Straße', () => {
  const f = new Fahrzeug(AUTOS[0].werte);
  f.setze(g.SEE.x, g.SEE.z, 0);
  fahre(f, 1, {});
  assert.ok(f.ereignisse.some(e => e.art === 'wasser'));
  assert.ok(g.abstandStrasse(f.x, f.z) < 0);
});
for (const auto of AUTOS) {
  test(`${auto.name}: Rampen ergeben Sprünge`, () => {
    for (const p of g.RAMPEN) {
      const f = new Fahrzeug(auto.werte), s = Math.sin(p.w), c = Math.cos(p.w);
      f.setze(p.x - s * 30, p.z - c * 30, p.w);
      fahre(f, 6, { gas: 1 });
      const l = f.ereignisse.filter(e => e.art === 'landung');
      assert.ok(l.length && l[0].luftzeit > 0.3 && l[0].luftzeit < 4, JSON.stringify(l));
    }
  });
  test(`${auto.name}: eine Runde Ringstraße per Autopilot`, () => {
    const st = g.STRASSEN[0].stellen, m = st.length - 1, f = auf(auto.werte);
    let i = 0, zeit = 0, luft = 0, neben = 0, top = 0;
    while (i < m && zeit < 240) {
      // nächste Stelle suchen, je nach Tempo vorausschauen, vor Kurven vom Gas
      for (let k = i; k < Math.min(m + 1, i + 15); k++) if (Math.hypot(st[k].x - f.x, st[k].z - f.z) < Math.hypot(st[i].x - f.x, st[i].z - f.z)) i = k;
      const q = st[(i + 3 + Math.round(f.tempo * 0.2)) % m];
      let d = Math.atan2(q.x - f.x, q.z - f.z) - f.w; d = Math.atan2(Math.sin(d), Math.cos(d));
      let erlaubt = 99;
      for (let k = 0; k < 30; k++) {
        const u = st[(i + k) % m], v = st[(i + k + 6) % m];
        const kurve = Math.acos(g.klemm(u.dx * v.dx + u.dz * v.dz, -1, 1)) / 12;
        erlaubt = Math.min(erlaubt, Math.sqrt(1.6 * auto.werte.grip / (kurve + 1e-4) + 2 * 12 * k * 2));
      }
      f.schritt(SCHRITT, { gas: f.tempo < erlaubt ? 1 : 0, bremse: f.tempo > erlaubt + 1 ? 1 : 0, lenk: g.klemm(-d * 3, -1, 1) });
      assert.ok(Number.isFinite(f.y) && f.y >= g.hoehe(f.x, f.z) - 0.01);
      if (!f.amBoden) luft += SCHRITT; if (f.neben) neben += SCHRITT; top = Math.max(top, f.tempo); zeit += SCHRITT;
    }
    console.log(`  ${auto.name}: ${zeit.toFixed(0)} s, Spitze ${(top * 3.6).toFixed(0)} km/h, Luft ${luft.toFixed(1)} s, neben der Straße ${neben.toFixed(1)} s`);
    assert.ok(i >= m, 'Runde nicht geschafft');
    assert.ok(neben < 3 && luft < zeit * 0.1);
  });
}

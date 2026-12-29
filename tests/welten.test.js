// Jede Welt muss mit jedem Auto fahrbar sein: Ringstraße, Rampen, Looping, Ringe in der Luft.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../js/gelaende.js';
import { Fahrzeug, SCHRITT } from '../js/fahren.js';
import { AUTOS } from '../js/autos.js';
import { THEMEN } from '../js/themen.js';
import { NAMEN, KACHEL, kachelBild } from '../js/muster.js';
import { Sammlung } from '../js/sammeln.js';
import { Luftraum } from '../js/luft.js';
import { Bahn, TOR } from '../js/bahn.js';
import { Haeuser } from '../js/haeuser.js';

after(() => g.praege());
const winkel = d => Math.atan2(Math.sin(d), Math.cos(d));

/** Eine Runde Ringstraße, vorsichtig vor Kurven. */
function runde(auto, umwelt) {
  const st = g.STRASSEN[0].stellen, m = st.length - 1, f = new Fahrzeug(auto.werte, undefined, umwelt), griff = f.umwelt.griff * Math.min(1, f.umwelt.schwerkraft * 1.2);
  f.setze(st[0].x, st[0].z, Math.atan2(st[0].dx, st[0].dz));
  let i = 0, zeit = 0, luft = 0, neben = 0;
  while (i < m && zeit < 260) {
    for (let k = i; k < Math.min(m + 1, i + 15); k++) if (Math.hypot(st[k].x - f.x, st[k].z - f.z) < Math.hypot(st[i].x - f.x, st[i].z - f.z)) i = k;
    const q = st[(i + 3 + Math.round(f.tempo * 0.2)) % m], d = winkel(Math.atan2(q.x - f.x, q.z - f.z) - f.w);
    let erlaubt = 99;
    for (let k = 0; k < 30; k++) {
      const u = st[(i + k) % m], v = st[(i + k + 6) % m], kurve = Math.acos(g.klemm(u.dx * v.dx + u.dz * v.dz, -1, 1)) / 12;
      erlaubt = Math.min(erlaubt, Math.sqrt(1.6 * auto.werte.grip * griff / (kurve + 1e-4) + 2 * 12 * k * 2));
    }
    f.schritt(SCHRITT, { gas: f.tempo < erlaubt ? 1 : 0, bremse: f.tempo > erlaubt + 1 ? 1 : 0, lenk: g.klemm(-d * 3, -1, 1) });
    if (!f.amBoden) luft += SCHRITT; if (f.neben) neben += SCHRITT; zeit += SCHRITT;
  }
  return { fertig: i >= m, zeit, luft, neben };
}

for (const T of THEMEN) test(`Welt „${T.name}“ ist mit allen Autos fahrbar`, () => {
  g.praege(T.relief);
  // Straßen: nicht zu steil, über dem See, innerhalb der Welt
  let steil = 0;
  for (const s of g.STRASSEN) for (let i = 1; i < s.stellen.length; i++) {
    const a = s.stellen[i - 1], b = s.stellen[i];
    steil = Math.max(steil, Math.abs(g.bodenHoehe(b.x, b.z) - g.bodenHoehe(a.x, a.z)) / Math.hypot(b.x - a.x, b.z - a.z));
  }
  assert.ok(steil < (T.relief.wellen ? 0.36 : 0.2), `Steigung ${steil.toFixed(2)}`);
  // Ringe, Wolken und Ballons frei über dem Boden, Sammelstücke erreichbar
  const l = new Luftraum();
  for (const d of [...l.ringe, ...l.wolken, ...l.ballons]) { const h = d.y - g.bodenHoehe(d.x, d.z); assert.ok(h > 10 && h < 36, `Ring ${h.toFixed(1)} m über dem Boden`); }
  for (const d of new Sammlung().dinge) assert.ok(d.y > g.hoehe(d.x, d.z) + 0.5);
  const zeiten = [];
  for (const auto of AUTOS) {
    const r = runde(auto, T.umwelt); zeiten.push(r);
    assert.ok(r.fertig, `${auto.name}: Runde nicht geschafft`);
    assert.ok(r.neben < 6, `${auto.name}: ${r.neben.toFixed(1)} s neben der Straße`);
    g.RAMPEN.forEach((p, i) => {
      const f = new Fahrzeug(auto.werte, undefined, T.umwelt); f.setze(p.x - Math.sin(p.w) * 30, p.z - Math.cos(p.w) * 30, p.w);
      let l; for (let t = 0; t < 9 && !l; t += SCHRITT) { f.schritt(SCHRITT, { gas: 1 }); l = f.ereignisse.find(e => e.art === 'landung' && e.luftzeit > 0.3); }
      assert.ok(l && l.luftzeit < 6, `${auto.name}: Rampe ${i + 1} ohne Sprung`);
    });
    for (const richtung of [1, -1]) {
      const L = g.LOOPING, f = new Fahrzeug(auto.werte, undefined, T.umwelt), s = Math.sin(L.w), c = Math.cos(L.w), q = g.loopingSpur(0, richtung), weg = -62 * richtung;
      f.setze(L.x + s * weg + c * q, L.z + c * weg - s * q, L.w + (richtung > 0 ? 0 : Math.PI)); f.zuendeBoost();
      let geschafft = false;
      for (let t = 0; t < 12 && !geschafft; t += SCHRITT) {
        // auf der Spur bleiben wie ein aufmerksames Kind
        const quer = ((f.x - L.x) * c - (f.z - L.z) * s - q) * richtung;
        f.schritt(SCHRITT, { gas: 1, lenk: g.klemm(quer * 0.3 + winkel(f.w - L.w - (richtung > 0 ? 0 : Math.PI)) * 3, -1, 1) });
        geschafft = f.ereignisse.some(e => e.art === 'looping');
      }
      assert.ok(geschafft, `${auto.name}: Looping Richtung ${richtung}`);
    }
  }
  const mm = k => `${Math.min(...zeiten.map(z => z[k])).toFixed(0)}–${Math.max(...zeiten.map(z => z[k])).toFixed(0)} s`;
  console.log(`  ${T.name}: Steigung ${(steil * 100).toFixed(0)} %, Runde ${mm('zeit')}, Luft ${mm('luft')}, neben ${mm('neben')}`);
});
test('Auch Hochhäuser zerfallen in überschaubar viele Trümmer und kommen zur Ruhe', () => {
  g.praege();
  for (const T of THEMEN) for (const h of T.dorf.hoch) {
    const hindernis = {}, p = { x: 0, y: g.bodenHoehe(0, 40), z: 40, w: 0, b: 13, t: 13, h, first: T.dorf.art === 'flach' ? 0 : 5, wand: '#fff', dach: '#000', fenster: '#00f', hindernis };
    const haeuser = new Haeuser([p]), haus = haeuser.liste[0], f = new Fahrzeug(AUTOS[0].werte); f.setze(0, 0, 0);
    haus.schaden = 4; haeuser.treffer({ wucht: 9, hindernis, x: 0, y: p.y, z: 33, nx: 0, nz: -1 });
    assert.ok(haus.truemmer.teile.length < 420, `${T.name} ${h} m: ${haus.truemmer.teile.length} Teile`);
    let t = 0; for (; haus.truemmer.wach && t < 15; t += 1 / 60) haeuser.schritt(1 / 60, f); assert.ok(t < 12, `${T.name}: ${t.toFixed(1)} s`);
    for (const q of haus.truemmer.teile) assert.ok(q.y - g.bodenHoehe(q.x, q.z) < 3);
  }
});
test('Zugefrorener See trägt das Auto, dort ist es rutschig', () => {
  const T = THEMEN.find(t => t.id === 'winter'); g.praege(T.relief);
  const f = new Fahrzeug(AUTOS[0].werte, undefined, T.umwelt); f.setze(g.SEE.x, g.SEE.z, 0);
  for (let i = 0; i < 2 / SCHRITT; i++) f.schritt(SCHRITT, { gas: 1 });
  assert.ok(!f.ereignisse.some(e => e.art === 'wasser') && f.tempo > 8);
  for (let i = 0; i < 0.6 / SCHRITT; i++) f.schritt(SCHRITT, { gas: 1, lenk: 1 });
  assert.ok(f.rutscht > 1, `rutscht ${f.rutscht.toFixed(1)}`);
});
test('Zurück ins Land ergibt wieder dieselbe Landschaft', () => {
  g.praege(); const vorher = g.RASTER.hoehen.slice(); g.praege(THEMEN[5].relief); assert.notDeepEqual(g.RASTER.hoehen, vorher); g.praege(); assert.deepEqual(g.RASTER.hoehen, vorher);
});
test('Achterbahn: Jedes Auto fährt vom Tor bis zur Wiese mit, mit und ohne Gas', () => {
  const T = THEMEN.find(t => t.bahn); g.praege(T.relief); const bahn = new Bahn(), zeiten = [];
  for (let s = 2; s < bahn.laenge - 2; s++) {
    const a = bahn.lage(s), b = bahn.lage(s + 1), mal = (u, v) => u[0] * v[0] + u[1] * v[1] + u[2] * v[2];
    assert.ok(a.p[1] > g.bodenHoehe(a.p[0], a.p[2]) - 0.05, `bei ${s} m im Boden`);
    assert.ok(mal(a.vor, b.vor) > 0.97 && mal(a.oben, b.oben) > 0.9, `Knick bei ${s} m`);
    if (g.abstandStrasse(a.p[0], a.p[2]) < 0) assert.ok(a.p[1] - g.bodenHoehe(a.p[0], a.p[2]) > 5, `zu tief über der Straße bei ${s} m`);
  }
  const kopf = bahn.lagen.filter((l, i) => l.oben[1] < 0 && !(bahn.lagen[i - 1].oben[1] < 0)).length; assert.equal(kopf, 2, 'zwei Überschläge');
  for (const auto of AUTOS) for (const e of [{ gas: 1 }, {}, { bremse: 1 }]) {
    const f = new Fahrzeug(auto.werte, undefined, T.umwelt); f.strecke = bahn; f.setze(TOR.x - 40, TOR.z, TOR.w);
    let t = 0; for (; t < 100 && !f.ereignisse.some(x => x.art === 'bahnfahrt'); t += SCHRITT) f.schritt(SCHRITT, f.bahn ? e : { gas: 1 });
    assert.ok(!f.bahn && t < 90, `${auto.name}: ${t.toFixed(0)} s`); zeiten.push(t); assert.ok(f.amBoden && Math.abs(f.y - g.hoehe(f.x, f.z)) < 0.1);
    for (let k = 0; k < 120; k++) f.schritt(SCHRITT, {}); assert.ok(!f.bahn);
  }
  console.log(`  Achterbahn: ${bahn.laenge.toFixed(0)} m, ${Math.min(...zeiten).toFixed(0)} bis ${Math.max(...zeiten).toFixed(0)} s`);
});

test('Jede Welt nennt nur vorhandene Oberflächen', () => {
  for (const T of THEMEN) for (const m of Object.values(T.muster).flat()) assert.ok(NAMEN.includes(m), `${T.name}: ${m}`);
  for (const T of THEMEN) for (const k of ['waende', 'dach', 'halle', 'turm', 'boden', 'asphalt', 'erde']) assert.ok(T.muster[k], `${T.name}: ${k}`);
});
test('Oberflächen sind nahtlos und lassen die Grundfarbe unverändert', () => {
  for (const name of NAMEN) {
    const d = kachelBild(name), N = KACHEL, wert = (x, y) => d[(y * N + x) * 4]; let mittel = 0, naht = 0, innen = 0;
    for (let i = 0; i < d.length; i += 4) mittel += d[i]; mittel /= N * N; assert.ok(Math.abs(mittel - 127.5) < 6, `${name}: Helligkeit ${mittel.toFixed(0)}`);
    // Sprung am Rand nicht größer als zwischen Nachbarn an den stärksten Stellen im Bild (Fugen)
    for (const [a, b] of [[(i, k) => wert(k, i), 'quer'], [(i, k) => wert(i, k), 'hoch']]) {
      const sprung = k => { let s = 0; for (let i = 0; i < N; i++) s += Math.abs(a(i, k) - a(i, (k + 1) % N)); return s / N; };
      naht = sprung(N - 1); innen = Math.max(...Array.from({ length: N - 1 }, (_, k) => sprung(k))); assert.ok(naht <= innen * 1.15 + 1, `${name} ${b}: ${naht.toFixed(1)} gegen ${innen.toFixed(1)}`);
    }
  }
});

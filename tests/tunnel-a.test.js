// Teil einer Reihe, damit die Welten gleichzeitig geprüft werden: Tunnel mit Abzweigungen, Höhlen, Feuerreifen, Pfeilflächen und Hindernisse.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import * as g from '../js/gelaende.js';
import { Fahrzeug, Hindernisse, SCHRITT } from '../js/fahren.js';
import { AUTOS } from '../js/autos.js';
import { THEMEN } from '../js/themen.js';
import { Gewoelbe } from '../js/gewoelbe.js';
import { Parcours, KARTON, PFEIL } from '../js/parcours.js';
import { Sammlung } from '../js/sammeln.js';
import { Bahn } from '../js/bahn.js';

after(() => g.praege());
const winkel = d => Math.atan2(Math.sin(d), Math.cos(d));
const neu = (auto = AUTOS[0], umwelt) => { const G = new Gewoelbe(), h = new Hindernisse(); G.portale().forEach(w => h.dazu(w)); const f = new Fahrzeug(auto.werte, h, umwelt); f.gewoelbe = G; return { f, G, h }; };

for (const T of THEMEN.slice(0, 4)) test(`${T.name}: Tunnel und Höhle sind mit jedem Auto in beide Richtungen frei`, () => {
  g.praege(T.relief);
  for (const auto of AUTOS) for (const richtung of [1, -1]) {
    const { f, G } = neu(auto, T.umwelt);
    for (const v of G.liste) {
      const st = g.STRASSEN[v.strasse].stellen, L = st.length - 1, los = g.klemm(richtung > 0 ? v.von - 12 : v.bis + 12, 0, L), ende = g.klemm(richtung > 0 ? v.bis + 5 : v.von - 5, 6, L - 6), a = st[los];
      f.setze(a.x, a.z, Math.atan2(a.dx * richtung, a.dz * richtung)); let i = los, zeit = 0, drin = 0;
      while ((ende - i) * richtung > 0 && zeit < 40) {
        while (Math.hypot(st[i + richtung].x - f.x, st[i + richtung].z - f.z) < Math.hypot(st[i].x - f.x, st[i].z - f.z)) i += richtung;
        const q = st[g.klemm(i + richtung * 5, 0, L)], d = winkel(Math.atan2(q.x - f.x, q.z - f.z) - f.w);
        f.schritt(SCHRITT, { gas: f.tempo < 20 ? 1 : 0, lenk: g.klemm(-d * 3, -1, 1) }); zeit += SCHRITT; if (f.drinnen) drin += SCHRITT;
        assert.ok(f.y < g.hoehe(f.x, f.z) + 5, `${auto.name}: auf dem Dach statt im ${v.name}`);
      }
      assert.ok(zeit < 40 && drin > 1.5, `${auto.name}: ${v.name} ${zeit.toFixed(0)} s, drin ${drin.toFixed(1)} s`);
      assert.ok(!f.ereignisse.some(e => e.art === 'stoss'), `${auto.name}: stößt im ${v.name} an`);
    }
  }
  // Die Achterbahn und der Boden dürfen nicht in den Hohlraum ragen
  const G = new Gewoelbe();
  if (T.bahn) for (const { p } of new Bahn().lagen) { const o = G.ort(p[0], p[2]); assert.ok(!o || p[1] > o.dach + 1, `Achterbahn im ${o?.g.name}`); }
  for (const v of G.liste) for (const s of v.st) for (const q of [-0.8, -0.4, 0.4, 0.8]) { const h = g.bodenHoehe(s.x + s.dz * s.W * q, s.z - s.dx * s.W * q) - s.y; assert.ok(h < 2.6, `${v.name}: Boden ${h.toFixed(1)} m hoch`); }
});
